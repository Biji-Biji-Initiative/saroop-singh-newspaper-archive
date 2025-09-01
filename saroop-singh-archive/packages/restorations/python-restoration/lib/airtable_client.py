"""
Airtable client for managing restoration records and metadata.
Handles CRUD operations, status updates, and webhook processing.
"""

import os
import aiohttp
import asyncio
from datetime import datetime
from typing import Dict, List, Optional, Any
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class AirtableClient:
    def __init__(self):
        self.base_id = os.getenv('AIRTABLE_BASE_ID')
        self.api_key = os.getenv('AIRTABLE_API_KEY')
        self.base_url = f"https://api.airtable.com/v0/{self.base_id}"
        
        if not self.base_id or not self.api_key:
            raise ValueError("AIRTABLE_BASE_ID and AIRTABLE_API_KEY must be set")
        
        self.headers = {
            'Authorization': f'Bearer {self.api_key}',
            'Content-Type': 'application/json'
        }
        
        # Rate limiting
        self.last_request_time = 0
        self.min_request_interval = 0.2  # 5 requests per second max
    
    async def _rate_limit(self):
        """Enforce rate limiting for Airtable API."""
        now = asyncio.get_event_loop().time()
        time_since_last = now - self.last_request_time
        
        if time_since_last < self.min_request_interval:
            await asyncio.sleep(self.min_request_interval - time_since_last)
        
        self.last_request_time = asyncio.get_event_loop().time()
    
    async def _make_request(self, method: str, url: str, data: Optional[Dict] = None) -> Dict:
        """Make rate-limited request to Airtable API."""
        await self._rate_limit()
        
        async with aiohttp.ClientSession() as session:
            try:
                async with session.request(
                    method=method,
                    url=url,
                    headers=self.headers,
                    json=data if data else None
                ) as response:
                    
                    if response.status == 429:  # Rate limited
                        retry_after = int(response.headers.get('Retry-After', 30))
                        logger.warning(f"Rate limited, waiting {retry_after} seconds")
                        await asyncio.sleep(retry_after)
                        return await self._make_request(method, url, data)
                    
                    response_data = await response.json()
                    
                    if response.status >= 400:
                        logger.error(f"Airtable API error: {response.status} - {response_data}")
                        raise Exception(f"Airtable API error: {response_data}")
                    
                    return response_data
                    
            except Exception as e:
                logger.error(f"Request failed: {str(e)}")
                raise
    
    async def get_record(self, table_name: str, record_id: str) -> Optional[Dict]:
        """Get a specific record from Airtable."""
        try:
            url = f"{self.base_url}/{table_name}/{record_id}"
            response = await self._make_request('GET', url)
            return response
            
        except Exception as e:
            logger.error(f"Error getting record {record_id}: {str(e)}")
            return None
    
    async def get_records(self, table_name: str, filter_formula: Optional[str] = None, 
                         sort: Optional[List[Dict]] = None, max_records: int = 100) -> List[Dict]:
        """Get multiple records from Airtable."""
        try:
            url = f"{self.base_url}/{table_name}"
            params = {}
            
            if filter_formula:
                params['filterByFormula'] = filter_formula
            
            if sort:
                for i, sort_item in enumerate(sort):
                    params[f'sort[{i}][field]'] = sort_item['field']
                    params[f'sort[{i}][direction]'] = sort_item.get('direction', 'asc')
            
            if max_records:
                params['maxRecords'] = max_records
            
            # Build URL with parameters
            if params:
                param_string = '&'.join([f"{k}={v}" for k, v in params.items()])
                url = f"{url}?{param_string}"
            
            response = await self._make_request('GET', url)
            return response.get('records', [])
            
        except Exception as e:
            logger.error(f"Error getting records from {table_name}: {str(e)}")
            return []
    
    async def get_recent_records(self, table_name: str, limit: int = 50) -> List[Dict]:
        """Get recent records sorted by creation date."""
        try:
            sort = [{'field': 'Created', 'direction': 'desc'}]
            return await self.get_records(table_name, sort=sort, max_records=limit)
            
        except Exception as e:
            logger.error(f"Error getting recent records: {str(e)}")
            return []
    
    async def create_record(self, table_name: str, fields: Dict) -> Optional[Dict]:
        """Create a new record in Airtable."""
        try:
            url = f"{self.base_url}/{table_name}"
            data = {'fields': fields}
            
            response = await self._make_request('POST', url, data)
            logger.info(f"Created record in {table_name}: {response.get('id')}")
            return response
            
        except Exception as e:
            logger.error(f"Error creating record in {table_name}: {str(e)}")
            return None
    
    async def update_record(self, table_name: str, record_id: str, fields: Dict) -> Optional[Dict]:
        """Update an existing record in Airtable."""
        try:
            url = f"{self.base_url}/{table_name}/{record_id}"
            data = {'fields': fields}
            
            response = await self._make_request('PATCH', url, data)
            logger.info(f"Updated record {record_id} in {table_name}")
            return response
            
        except Exception as e:
            logger.error(f"Error updating record {record_id}: {str(e)}")
            return None
    
    async def update_restoration_status(self, record_id: str, status: str, 
                                      result_url: Optional[str] = None, 
                                      error_message: Optional[str] = None) -> bool:
        """Update restoration processing status."""
        try:
            fields = {
                'Processing_Status': status,
                'Last_Updated': datetime.utcnow().isoformat()
            }
            
            if result_url:
                fields['Restored_Image'] = [{
                    'url': result_url,
                    'filename': f'restored_{record_id}.jpg'
                }]
            
            if error_message:
                fields['Error_Message'] = error_message
            
            result = await self.update_record('Restorations', record_id, fields)
            return result is not None
            
        except Exception as e:
            logger.error(f"Error updating restoration status: {str(e)}")
            return False
    
    async def get_pending_restorations(self) -> List[Dict]:
        """Get records that need processing."""
        try:
            filter_formula = "OR({Processing_Status} = 'Pending', {Processing_Status} = 'Queued')"
            records = await self.get_records('Restorations', filter_formula=filter_formula)
            return records
            
        except Exception as e:
            logger.error(f"Error getting pending restorations: {str(e)}")
            return []
    
    async def get_high_priority_records(self) -> List[Dict]:
        """Get high priority records that need immediate processing."""
        try:
            filter_formula = "AND({Processing_Priority} = 'High', OR({Processing_Status} = 'Pending', {Processing_Status} = 'Queued'))"
            records = await self.get_records('Restorations', filter_formula=filter_formula)
            return records
            
        except Exception as e:
            logger.error(f"Error getting high priority records: {str(e)}")
            return []
    
    async def batch_update_records(self, table_name: str, updates: List[Dict]) -> List[Dict]:
        """Update multiple records in batch (max 10 per request)."""
        try:
            results = []
            
            # Process in batches of 10 (Airtable limit)
            for i in range(0, len(updates), 10):
                batch = updates[i:i+10]
                
                url = f"{self.base_url}/{table_name}"
                data = {'records': batch}
                
                response = await self._make_request('PATCH', url, data)
                results.extend(response.get('records', []))
                
                logger.info(f"Updated batch of {len(batch)} records in {table_name}")
            
            return results
            
        except Exception as e:
            logger.error(f"Error in batch update: {str(e)}")
            return []
    
    async def search_records(self, table_name: str, search_term: str, 
                           search_fields: List[str] = None) -> List[Dict]:
        """Search for records containing specific text."""
        try:
            if not search_fields:
                search_fields = ['Name', 'Description', 'Notes']
            
            # Build search formula
            search_conditions = []
            for field in search_fields:
                search_conditions.append(f"FIND(LOWER('{search_term.lower()}'), LOWER({{{field}}})) > 0")
            
            filter_formula = "OR(" + ", ".join(search_conditions) + ")"
            
            records = await self.get_records(table_name, filter_formula=filter_formula)
            return records
            
        except Exception as e:
            logger.error(f"Error searching records: {str(e)}")
            return []
    
    async def get_processing_stats(self) -> Dict:
        """Get statistics about processing status."""
        try:
            records = await self.get_records('Restorations', max_records=1000)
            
            stats = {
                'total_records': len(records),
                'status_counts': {},
                'priority_counts': {},
                'recent_activity': 0
            }
            
            # Count by status and priority
            recent_cutoff = datetime.utcnow().timestamp() - (24 * 60 * 60)  # 24 hours ago
            
            for record in records:
                fields = record.get('fields', {})
                
                # Status counts
                status = fields.get('Processing_Status', 'Unknown')
                stats['status_counts'][status] = stats['status_counts'].get(status, 0) + 1
                
                # Priority counts
                priority = fields.get('Processing_Priority', 'Normal')
                stats['priority_counts'][priority] = stats['priority_counts'].get(priority, 0) + 1
                
                # Recent activity
                created_time = fields.get('Created')
                if created_time:
                    created_timestamp = datetime.fromisoformat(created_time.replace('Z', '+00:00')).timestamp()
                    if created_timestamp > recent_cutoff:
                        stats['recent_activity'] += 1
            
            return stats
            
        except Exception as e:
            logger.error(f"Error getting processing stats: {str(e)}")
            return {'error': str(e)}