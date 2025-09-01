"""
Job queue management for handling image restoration processing.
Supports priority queues, batch processing, and status tracking.
"""

import os
import json
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
import redis.asyncio as redis
import logging
from dataclasses import dataclass, asdict
from enum import Enum

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class JobStatus(Enum):
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class Priority(Enum):
    LOW = "low"
    NORMAL = "normal"
    HIGH = "high"
    URGENT = "urgent"

@dataclass
class Job:
    job_id: str
    status: JobStatus
    created_at: datetime
    updated_at: datetime
    priority: Priority
    image_url: str
    restoration_type: str
    metadata: Dict[str, Any]
    airtable_record_id: Optional[str] = None
    batch_id: Optional[str] = None
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    retry_count: int = 0
    max_retries: int = 3

class QueueManager:
    def __init__(self):
        # Redis connection for job queue
        redis_url = os.getenv('REDIS_URL', 'redis://localhost:6379')
        self.redis = redis.from_url(redis_url, decode_responses=True)
        
        # Queue names
        self.job_queue_key = "restoration:jobs"
        self.processing_queue_key = "restoration:processing"
        self.completed_queue_key = "restoration:completed"
        self.failed_queue_key = "restoration:failed"
        
        # Job data storage
        self.job_data_prefix = "restoration:job:"
        self.batch_data_prefix = "restoration:batch:"
        
        # Priority queues
        self.priority_queues = {
            Priority.URGENT: "restoration:queue:urgent",
            Priority.HIGH: "restoration:queue:high", 
            Priority.NORMAL: "restoration:queue:normal",
            Priority.LOW: "restoration:queue:low"
        }
        
        # Lock for concurrent processing
        self.processing_lock = asyncio.Lock()
    
    async def add_job(self, job_data: Dict) -> str:
        """Add a new job to the queue."""
        try:
            job_id = job_data.get('job_id')
            priority = Priority(job_data.get('priority', 'normal'))
            
            # Create job object
            job = Job(
                job_id=job_id,
                status=JobStatus.QUEUED,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
                priority=priority,
                image_url=job_data.get('image_url'),
                restoration_type=job_data.get('restoration_type', 'standard'),
                metadata=job_data.get('metadata', {}),
                airtable_record_id=job_data.get('airtable_record_id'),
                batch_id=job_data.get('batch_id')
            )
            
            # Store job data
            await self.redis.hset(
                f"{self.job_data_prefix}{job_id}",
                mapping=self._serialize_job(job)
            )
            
            # Add to priority queue
            queue_key = self.priority_queues[priority]
            await self.redis.lpush(queue_key, job_id)
            
            # Add to general job queue for tracking
            await self.redis.zadd(
                self.job_queue_key,
                {job_id: datetime.utcnow().timestamp()}
            )
            
            logger.info(f"Added job {job_id} to {priority.value} priority queue")
            return job_id
            
        except Exception as e:
            logger.error(f"Error adding job to queue: {str(e)}")
            raise
    
    async def get_next_job(self) -> Optional[Job]:
        """Get the next job from priority queues."""
        try:
            async with self.processing_lock:
                # Check queues in priority order
                for priority in [Priority.URGENT, Priority.HIGH, Priority.NORMAL, Priority.LOW]:
                    queue_key = self.priority_queues[priority]
                    job_id = await self.redis.rpop(queue_key)
                    
                    if job_id:
                        # Get job data
                        job = await self.get_job(job_id)
                        if job and job.status == JobStatus.QUEUED:
                            # Mark as processing
                            await self.update_job_status(job_id, JobStatus.PROCESSING)
                            return job
                
                return None
                
        except Exception as e:
            logger.error(f"Error getting next job: {str(e)}")
            return None
    
    async def get_job(self, job_id: str) -> Optional[Job]:
        """Get job by ID."""
        try:
            job_data = await self.redis.hgetall(f"{self.job_data_prefix}{job_id}")
            if job_data:
                return self._deserialize_job(job_data)
            return None
            
        except Exception as e:
            logger.error(f"Error getting job {job_id}: {str(e)}")
            return None
    
    async def update_job_status(self, job_id: str, status: JobStatus, result: Optional[Dict] = None):
        """Update job status and result."""
        try:
            job = await self.get_job(job_id)
            if not job:
                logger.error(f"Job {job_id} not found for status update")
                return
            
            # Update job fields
            job.status = status
            job.updated_at = datetime.utcnow()
            
            if result:
                if status == JobStatus.COMPLETED:
                    job.result = result
                elif status == JobStatus.FAILED:
                    job.error = result.get('error', 'Unknown error')
            
            # Store updated job
            await self.redis.hset(
                f"{self.job_data_prefix}{job_id}",
                mapping=self._serialize_job(job)
            )
            
            # Move to appropriate tracking queue
            if status == JobStatus.PROCESSING:
                await self.redis.zadd(
                    self.processing_queue_key,
                    {job_id: datetime.utcnow().timestamp()}
                )
            elif status == JobStatus.COMPLETED:
                await self.redis.zadd(
                    self.completed_queue_key,
                    {job_id: datetime.utcnow().timestamp()}
                )
                await self.redis.zrem(self.processing_queue_key, job_id)
            elif status == JobStatus.FAILED:
                await self.redis.zadd(
                    self.failed_queue_key,
                    {job_id: datetime.utcnow().timestamp()}
                )
                await self.redis.zrem(self.processing_queue_key, job_id)
            
            logger.info(f"Updated job {job_id} status to {status.value}")
            
        except Exception as e:
            logger.error(f"Error updating job status: {str(e)}")
    
    async def get_batch_jobs(self, batch_id: str) -> List[Job]:
        """Get all jobs in a batch."""
        try:
            # Get all job IDs
            job_ids = await self.redis.zrange(self.job_queue_key, 0, -1)
            
            batch_jobs = []
            for job_id in job_ids:
                job = await self.get_job(job_id)
                if job and job.batch_id == batch_id:
                    batch_jobs.append(job)
            
            return batch_jobs
            
        except Exception as e:
            logger.error(f"Error getting batch jobs: {str(e)}")
            return []
    
    async def get_queue_stats(self) -> Dict:
        """Get queue statistics."""
        try:
            stats = {
                'timestamp': datetime.utcnow().isoformat(),
                'queued_jobs': 0,
                'processing_jobs': 0,
                'completed_jobs': 0,
                'failed_jobs': 0,
                'priority_breakdown': {},
                'average_processing_time': 0
            }
            
            # Count jobs by status
            stats['queued_jobs'] = await self.redis.zcard(self.job_queue_key)
            stats['processing_jobs'] = await self.redis.zcard(self.processing_queue_key)
            stats['completed_jobs'] = await self.redis.zcard(self.completed_queue_key)
            stats['failed_jobs'] = await self.redis.zcard(self.failed_queue_key)
            
            # Count by priority
            for priority in Priority:
                queue_key = self.priority_queues[priority]
                count = await self.redis.llen(queue_key)
                stats['priority_breakdown'][priority.value] = count
            
            # Calculate average processing time
            completed_jobs = await self.redis.zrange(self.completed_queue_key, -100, -1)  # Last 100
            if completed_jobs:
                processing_times = []
                for job_id in completed_jobs:
                    job = await self.get_job(job_id)
                    if job and job.status == JobStatus.COMPLETED:
                        time_diff = (job.updated_at - job.created_at).total_seconds()
                        processing_times.append(time_diff)
                
                if processing_times:
                    stats['average_processing_time'] = sum(processing_times) / len(processing_times)
            
            return stats
            
        except Exception as e:
            logger.error(f"Error getting queue stats: {str(e)}")
            return {'error': str(e)}
    
    async def get_jobs_since(self, since_date: datetime) -> List[Job]:
        """Get jobs created since a specific date."""
        try:
            timestamp = since_date.timestamp()
            job_ids = await self.redis.zrangebyscore(self.job_queue_key, timestamp, '+inf')
            
            jobs = []
            for job_id in job_ids:
                job = await self.get_job(job_id)
                if job:
                    jobs.append(job)
            
            return jobs
            
        except Exception as e:
            logger.error(f"Error getting jobs since date: {str(e)}")
            return []
    
    async def cancel_job(self, job_id: str) -> bool:
        """Cancel a pending job."""
        try:
            job = await self.get_job(job_id)
            if not job:
                return False
            
            if job.status in [JobStatus.QUEUED, JobStatus.PROCESSING]:
                await self.update_job_status(job_id, JobStatus.CANCELLED)
                
                # Remove from priority queue if still there
                queue_key = self.priority_queues[job.priority]
                await self.redis.lrem(queue_key, 0, job_id)
                
                logger.info(f"Cancelled job {job_id}")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error cancelling job: {str(e)}")
            return False
    
    async def cancel_jobs_for_record(self, record_id: str) -> int:
        """Cancel all jobs for a specific Airtable record."""
        try:
            cancelled_count = 0
            job_ids = await self.redis.zrange(self.job_queue_key, 0, -1)
            
            for job_id in job_ids:
                job = await self.get_job(job_id)
                if job and job.airtable_record_id == record_id:
                    if await self.cancel_job(job_id):
                        cancelled_count += 1
            
            logger.info(f"Cancelled {cancelled_count} jobs for record {record_id}")
            return cancelled_count
            
        except Exception as e:
            logger.error(f"Error cancelling jobs for record: {str(e)}")
            return 0
    
    async def retry_failed_job(self, job_id: str) -> bool:
        """Retry a failed job if within retry limits."""
        try:
            job = await self.get_job(job_id)
            if not job or job.status != JobStatus.FAILED:
                return False
            
            if job.retry_count >= job.max_retries:
                logger.warning(f"Job {job_id} has exceeded max retries")
                return False
            
            # Increment retry count and reset to queued
            job.retry_count += 1
            job.status = JobStatus.QUEUED
            job.updated_at = datetime.utcnow()
            job.error = None
            
            # Store updated job
            await self.redis.hset(
                f"{self.job_data_prefix}{job_id}",
                mapping=self._serialize_job(job)
            )
            
            # Re-add to priority queue
            queue_key = self.priority_queues[job.priority]
            await self.redis.lpush(queue_key, job_id)
            
            # Remove from failed queue
            await self.redis.zrem(self.failed_queue_key, job_id)
            
            logger.info(f"Retrying job {job_id} (attempt {job.retry_count})")
            return True
            
        except Exception as e:
            logger.error(f"Error retrying job: {str(e)}")
            return False
    
    async def cleanup_old_jobs(self, max_age_days: int = 7):
        """Clean up old completed and failed jobs."""
        try:
            cutoff_timestamp = (datetime.utcnow() - timedelta(days=max_age_days)).timestamp()
            
            # Remove old completed jobs
            old_completed = await self.redis.zrangebyscore(
                self.completed_queue_key, 0, cutoff_timestamp
            )
            
            # Remove old failed jobs  
            old_failed = await self.redis.zrangebyscore(
                self.failed_queue_key, 0, cutoff_timestamp
            )
            
            # Delete job data and remove from queues
            cleanup_count = 0
            for job_id in old_completed + old_failed:
                await self.redis.delete(f"{self.job_data_prefix}{job_id}")
                await self.redis.zrem(self.completed_queue_key, job_id)
                await self.redis.zrem(self.failed_queue_key, job_id)
                await self.redis.zrem(self.job_queue_key, job_id)
                cleanup_count += 1
            
            logger.info(f"Cleaned up {cleanup_count} old jobs")
            return cleanup_count
            
        except Exception as e:
            logger.error(f"Error cleaning up old jobs: {str(e)}")
            return 0
    
    def _serialize_job(self, job: Job) -> Dict[str, str]:
        """Serialize job object for Redis storage."""
        return {
            'job_id': job.job_id,
            'status': job.status.value,
            'created_at': job.created_at.isoformat(),
            'updated_at': job.updated_at.isoformat(),
            'priority': job.priority.value,
            'image_url': job.image_url,
            'restoration_type': job.restoration_type,
            'metadata': json.dumps(job.metadata),
            'airtable_record_id': job.airtable_record_id or '',
            'batch_id': job.batch_id or '',
            'result': json.dumps(job.result) if job.result else '',
            'error': job.error or '',
            'retry_count': str(job.retry_count),
            'max_retries': str(job.max_retries)
        }
    
    def _deserialize_job(self, data: Dict[str, str]) -> Job:
        """Deserialize job object from Redis data."""
        return Job(
            job_id=data['job_id'],
            status=JobStatus(data['status']),
            created_at=datetime.fromisoformat(data['created_at']),
            updated_at=datetime.fromisoformat(data['updated_at']),
            priority=Priority(data['priority']),
            image_url=data['image_url'],
            restoration_type=data['restoration_type'],
            metadata=json.loads(data['metadata']) if data['metadata'] else {},
            airtable_record_id=data['airtable_record_id'] if data['airtable_record_id'] else None,
            batch_id=data['batch_id'] if data['batch_id'] else None,
            result=json.loads(data['result']) if data['result'] else None,
            error=data['error'] if data['error'] else None,
            retry_count=int(data['retry_count']),
            max_retries=int(data['max_retries'])
        )