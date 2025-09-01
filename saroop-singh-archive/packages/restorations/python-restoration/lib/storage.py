"""
Cloud storage management for original images and restoration results.
Supports multiple storage backends (AWS S3, Cloudinary, local filesystem).
"""

import os
import io
import asyncio
import aiohttp
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any
from urllib.parse import urlparse
import hashlib
import mimetypes
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class StorageManager:
    def __init__(self):
        self.storage_backend = os.getenv('STORAGE_BACKEND', 'cloudinary')  # cloudinary, s3, local
        self.base_url = self._setup_storage_backend()
        
        # Cache for downloaded images (in-memory, small cache)
        self.image_cache = {}
        self.cache_max_size = 50  # Max cached images
        self.cache_ttl = 3600  # 1 hour cache TTL
    
    def _setup_storage_backend(self) -> str:
        """Setup and configure storage backend."""
        if self.storage_backend == 'cloudinary':
            return self._setup_cloudinary()
        elif self.storage_backend == 's3':
            return self._setup_s3()
        elif self.storage_backend == 'local':
            return self._setup_local_storage()
        else:
            raise ValueError(f"Unsupported storage backend: {self.storage_backend}")
    
    def _setup_cloudinary(self) -> str:
        """Setup Cloudinary configuration."""
        self.cloudinary_cloud_name = os.getenv('CLOUDINARY_CLOUD_NAME')
        self.cloudinary_api_key = os.getenv('CLOUDINARY_API_KEY')
        self.cloudinary_api_secret = os.getenv('CLOUDINARY_API_SECRET')
        
        if not all([self.cloudinary_cloud_name, self.cloudinary_api_key, self.cloudinary_api_secret]):
            raise ValueError("Cloudinary credentials not properly configured")
        
        return f"https://api.cloudinary.com/v1_1/{self.cloudinary_cloud_name}"
    
    def _setup_s3(self) -> str:
        """Setup AWS S3 configuration."""
        import boto3
        
        self.s3_bucket = os.getenv('S3_BUCKET_NAME')
        self.s3_region = os.getenv('S3_REGION', 'us-east-1')
        aws_access_key = os.getenv('AWS_ACCESS_KEY_ID')
        aws_secret_key = os.getenv('AWS_SECRET_ACCESS_KEY')
        
        if not all([self.s3_bucket, aws_access_key, aws_secret_key]):
            raise ValueError("S3 credentials not properly configured")
        
        self.s3_client = boto3.client(
            's3',
            region_name=self.s3_region,
            aws_access_key_id=aws_access_key,
            aws_secret_access_key=aws_secret_key
        )
        
        return f"https://{self.s3_bucket}.s3.{self.s3_region}.amazonaws.com"
    
    def _setup_local_storage(self) -> str:
        """Setup local filesystem storage."""
        self.local_storage_path = os.getenv('LOCAL_STORAGE_PATH', '/tmp/restorations')
        os.makedirs(self.local_storage_path, exist_ok=True)
        os.makedirs(f"{self.local_storage_path}/originals", exist_ok=True)
        os.makedirs(f"{self.local_storage_path}/restored", exist_ok=True)
        
        return f"file://{self.local_storage_path}"
    
    async def download_image(self, image_url: str) -> bytes:
        """Download image from URL with caching."""
        try:
            # Check cache first
            url_hash = hashlib.md5(image_url.encode()).hexdigest()
            if url_hash in self.image_cache:
                cache_entry = self.image_cache[url_hash]
                if datetime.utcnow().timestamp() - cache_entry['timestamp'] < self.cache_ttl:
                    logger.info(f"Retrieved image from cache: {image_url[:50]}...")
                    return cache_entry['data']
                else:
                    # Remove expired entry
                    del self.image_cache[url_hash]
            
            # Download image
            async with aiohttp.ClientSession() as session:
                async with session.get(image_url) as response:
                    if response.status != 200:
                        raise Exception(f"Failed to download image: HTTP {response.status}")
                    
                    image_data = await response.read()
                    
                    # Cache the image (if cache not full)
                    if len(self.image_cache) < self.cache_max_size:
                        self.image_cache[url_hash] = {
                            'data': image_data,
                            'timestamp': datetime.utcnow().timestamp()
                        }
                    
                    logger.info(f"Downloaded image: {len(image_data)} bytes from {image_url[:50]}...")
                    return image_data
                    
        except Exception as e:
            logger.error(f"Error downloading image from {image_url}: {str(e)}")
            raise
    
    async def upload_result(self, image_data: bytes, job_id: str, filename: str) -> str:
        """Upload restoration result to storage backend."""
        try:
            if self.storage_backend == 'cloudinary':
                return await self._upload_to_cloudinary(image_data, job_id, filename)
            elif self.storage_backend == 's3':
                return await self._upload_to_s3(image_data, job_id, filename)
            elif self.storage_backend == 'local':
                return await self._upload_to_local(image_data, job_id, filename)
            else:
                raise ValueError(f"Unsupported storage backend: {self.storage_backend}")
                
        except Exception as e:
            logger.error(f"Error uploading result: {str(e)}")
            raise
    
    async def _upload_to_cloudinary(self, image_data: bytes, job_id: str, filename: str) -> str:
        """Upload image to Cloudinary."""
        try:
            import base64
            import hmac
            import time
            
            # Prepare upload parameters
            timestamp = int(time.time())
            public_id = f"restorations/{job_id}/{filename.split('.')[0]}"
            
            # Create signature
            params = {
                'timestamp': timestamp,
                'public_id': public_id,
                'folder': 'restorations'
            }
            
            # Sort parameters and create signature string
            signature_string = '&'.join([f"{k}={v}" for k, v in sorted(params.items())])
            signature_string += self.cloudinary_api_secret
            
            signature = hashlib.sha1(signature_string.encode()).hexdigest()
            
            # Prepare form data
            form_data = aiohttp.FormData()
            form_data.add_field('file', image_data, filename=filename, content_type='image/jpeg')
            form_data.add_field('api_key', self.cloudinary_api_key)
            form_data.add_field('timestamp', str(timestamp))
            form_data.add_field('signature', signature)
            form_data.add_field('public_id', public_id)
            form_data.add_field('folder', 'restorations')
            
            # Upload to Cloudinary
            upload_url = f"{self.base_url}/image/upload"
            
            async with aiohttp.ClientSession() as session:
                async with session.post(upload_url, data=form_data) as response:
                    if response.status != 200:
                        error_text = await response.text()
                        raise Exception(f"Cloudinary upload failed: {error_text}")
                    
                    result = await response.json()
                    image_url = result['secure_url']
                    
                    logger.info(f"Uploaded to Cloudinary: {image_url}")
                    return image_url
                    
        except Exception as e:
            logger.error(f"Cloudinary upload error: {str(e)}")
            raise
    
    async def _upload_to_s3(self, image_data: bytes, job_id: str, filename: str) -> str:
        """Upload image to AWS S3."""
        try:
            # Generate S3 key
            s3_key = f"restorations/{job_id}/{filename}"
            
            # Determine content type
            content_type = mimetypes.guess_type(filename)[0] or 'image/jpeg'
            
            # Upload to S3
            self.s3_client.put_object(
                Bucket=self.s3_bucket,
                Key=s3_key,
                Body=image_data,
                ContentType=content_type,
                ACL='public-read'  # Make publicly accessible
            )
            
            # Generate public URL
            image_url = f"https://{self.s3_bucket}.s3.{self.s3_region}.amazonaws.com/{s3_key}"
            
            logger.info(f"Uploaded to S3: {image_url}")
            return image_url
            
        except Exception as e:
            logger.error(f"S3 upload error: {str(e)}")
            raise
    
    async def _upload_to_local(self, image_data: bytes, job_id: str, filename: str) -> str:
        """Upload image to local filesystem."""
        try:
            # Create job directory
            job_dir = f"{self.local_storage_path}/restored/{job_id}"
            os.makedirs(job_dir, exist_ok=True)
            
            # Write file
            file_path = f"{job_dir}/{filename}"
            with open(file_path, 'wb') as f:
                f.write(image_data)
            
            # Generate public URL (would need web server in production)
            image_url = f"file://{file_path}"
            
            logger.info(f"Uploaded to local storage: {image_url}")
            return image_url
            
        except Exception as e:
            logger.error(f"Local storage upload error: {str(e)}")
            raise
    
    async def generate_signed_url(self, file_path: str, expiry_hours: int = 24) -> str:
        """Generate signed URL for secure access to stored files."""
        try:
            if self.storage_backend == 's3':
                return self._generate_s3_signed_url(file_path, expiry_hours)
            elif self.storage_backend == 'cloudinary':
                return self._generate_cloudinary_signed_url(file_path, expiry_hours)
            else:
                # For local storage, just return the path (would need proper implementation)
                return file_path
                
        except Exception as e:
            logger.error(f"Error generating signed URL: {str(e)}")
            return file_path
    
    def _generate_s3_signed_url(self, file_path: str, expiry_hours: int) -> str:
        """Generate S3 signed URL."""
        try:
            response = self.s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': self.s3_bucket, 'Key': file_path},
                ExpiresIn=expiry_hours * 3600
            )
            return response
            
        except Exception as e:
            logger.error(f"Error generating S3 signed URL: {str(e)}")
            return file_path
    
    def _generate_cloudinary_signed_url(self, file_path: str, expiry_hours: int) -> str:
        """Generate Cloudinary signed URL."""
        try:
            import time
            
            # Extract public ID from path
            public_id = file_path.replace('restorations/', '')
            
            # Calculate expiration timestamp
            expiration = int(time.time()) + (expiry_hours * 3600)
            
            # Create signature for transformation
            transformation = f"c_limit,w_2048,q_auto,f_auto"
            signature_string = f"public_id={public_id}&timestamp={expiration}&transformation={transformation}{self.cloudinary_api_secret}"
            signature = hashlib.sha1(signature_string.encode()).hexdigest()
            
            # Generate signed URL
            signed_url = (f"https://res.cloudinary.com/{self.cloudinary_cloud_name}/image/upload/"
                         f"{transformation},s--{signature[:8]}--/{public_id}")
            
            return signed_url
            
        except Exception as e:
            logger.error(f"Error generating Cloudinary signed URL: {str(e)}")
            return file_path
    
    async def delete_file(self, file_path: str) -> bool:
        """Delete file from storage."""
        try:
            if self.storage_backend == 'cloudinary':
                return await self._delete_from_cloudinary(file_path)
            elif self.storage_backend == 's3':
                return await self._delete_from_s3(file_path)
            elif self.storage_backend == 'local':
                return await self._delete_from_local(file_path)
            
            return False
            
        except Exception as e:
            logger.error(f"Error deleting file: {str(e)}")
            return False
    
    async def _delete_from_cloudinary(self, public_id: str) -> bool:
        """Delete image from Cloudinary."""
        try:
            import time
            
            timestamp = int(time.time())
            
            # Create signature
            signature_string = f"public_id={public_id}&timestamp={timestamp}{self.cloudinary_api_secret}"
            signature = hashlib.sha1(signature_string.encode()).hexdigest()
            
            # Delete request
            delete_url = f"{self.base_url}/image/destroy"
            
            form_data = aiohttp.FormData()
            form_data.add_field('api_key', self.cloudinary_api_key)
            form_data.add_field('timestamp', str(timestamp))
            form_data.add_field('signature', signature)
            form_data.add_field('public_id', public_id)
            
            async with aiohttp.ClientSession() as session:
                async with session.post(delete_url, data=form_data) as response:
                    result = await response.json()
                    return result.get('result') == 'ok'
                    
        except Exception as e:
            logger.error(f"Cloudinary delete error: {str(e)}")
            return False
    
    async def _delete_from_s3(self, file_path: str) -> bool:
        """Delete file from S3."""
        try:
            self.s3_client.delete_object(Bucket=self.s3_bucket, Key=file_path)
            return True
            
        except Exception as e:
            logger.error(f"S3 delete error: {str(e)}")
            return False
    
    async def _delete_from_local(self, file_path: str) -> bool:
        """Delete file from local storage."""
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                return True
            return False
            
        except Exception as e:
            logger.error(f"Local delete error: {str(e)}")
            return False
    
    async def get_storage_stats(self) -> Dict[str, Any]:
        """Get storage usage statistics."""
        try:
            stats = {
                'backend': self.storage_backend,
                'timestamp': datetime.utcnow().isoformat(),
                'cache_size': len(self.image_cache),
                'cache_max_size': self.cache_max_size
            }
            
            if self.storage_backend == 'local':
                # Calculate local storage usage
                total_size = 0
                file_count = 0
                
                for root, dirs, files in os.walk(self.local_storage_path):
                    for file in files:
                        file_path = os.path.join(root, file)
                        total_size += os.path.getsize(file_path)
                        file_count += 1
                
                stats.update({
                    'total_size_bytes': total_size,
                    'total_files': file_count,
                    'storage_path': self.local_storage_path
                })
            
            return stats
            
        except Exception as e:
            logger.error(f"Error getting storage stats: {str(e)}")
            return {'error': str(e)}
    
    async def cleanup_cache(self):
        """Clean up expired cache entries."""
        try:
            current_time = datetime.utcnow().timestamp()
            expired_keys = []
            
            for key, entry in self.image_cache.items():
                if current_time - entry['timestamp'] > self.cache_ttl:
                    expired_keys.append(key)
            
            for key in expired_keys:
                del self.image_cache[key]
            
            logger.info(f"Cleaned up {len(expired_keys)} expired cache entries")
            
        except Exception as e:
            logger.error(f"Error cleaning up cache: {str(e)}")