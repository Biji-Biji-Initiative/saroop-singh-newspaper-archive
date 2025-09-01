"""
Saroop Singh Archive - Image Restoration API Library
"""

__version__ = "1.0.0"
__author__ = "Saroop Singh Archive Project"

from .airtable_client import AirtableClient
from .gemini_image_processor import GeminiImageProcessor, create_processor, ProcessingConfig
from .queue_manager import QueueManager
from .storage import StorageManager

__all__ = [
    "AirtableClient",
    "GeminiImageProcessor",
    "create_processor",
    "ProcessingConfig",
    "QueueManager",
    "StorageManager"
]