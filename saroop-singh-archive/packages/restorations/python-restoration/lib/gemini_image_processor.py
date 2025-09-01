#!/usr/bin/env python3
"""
Gemini 2.5 Flash Image API Processor
Implements the latest Gemini image generation and understanding capabilities.

Models:
- gemini-2.5-flash: Image understanding (restoration instructions)
- gemini-2.5-flash-image-preview: Image generation (Nano Banana)

Features:
- Image restoration and enhancement
- Style transfer and creative remakes
- Batch processing with rate limiting
- Airtable integration
"""

import os
import base64
import time
import logging
from typing import Optional, Dict, Any, List, Tuple
from dataclasses import dataclass
from PIL import Image
import io
import google.generativeai as genai
from pyairtable import Api

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Model configurations
MODELS = {
    "understanding": "gemini-2.5-flash",  # For image analysis and instructions
    "generation": "gemini-2.5-flash-image-preview",  # Nano Banana for generation
    "legacy": "gemini-1.5-flash-8b"  # Fallback model
}

# Rate limiting
RATE_LIMITS = {
    "requests_per_second": 2,
    "requests_per_minute": 60,
    "max_retries": 3
}

@dataclass
class ProcessingConfig:
    """Configuration for image processing"""
    temperature: float = 0.7
    top_p: float = 0.95
    max_tokens: int = 1500
    model: str = "generation"
    safety_settings: Optional[Dict] = None
    
    @classmethod
    def from_prompt_category(cls, category: str) -> "ProcessingConfig":
        """Get optimal config based on prompt category"""
        configs = {
            "Restoration": cls(temperature=0.5, top_p=0.9, model="understanding"),
            "Colorization": cls(temperature=0.4, top_p=0.85, model="understanding"),
            "Enhancement": cls(temperature=0.6, top_p=0.9, model="understanding"),
            "Creative Remake": cls(temperature=0.8, top_p=0.95, model="understanding"),
            "Document Processing": cls(temperature=0.2, top_p=0.8, model="understanding")
        }
        return configs.get(category, cls())


class GeminiImageProcessor:
    """Main processor for Gemini image operations"""
    
    def __init__(self, api_key: str, airtable_config: Optional[Dict] = None):
        """Initialize processor with API credentials"""
        genai.configure(api_key=api_key)
        self.models = {}
        self.airtable = None
        
        if airtable_config:
            self.airtable = Api(airtable_config["api_key"])
            self.base_id = airtable_config["base_id"]
            
        # Initialize models
        self._init_models()
        
        # Rate limiting
        self.last_request_time = 0
        self.request_count = 0
        
    def _init_models(self):
        """Initialize Gemini models"""
        for name, model_id in MODELS.items():
            try:
                self.models[name] = genai.GenerativeModel(model_id)
                logger.info(f"Initialized model: {model_id}")
            except Exception as e:
                logger.error(f"Failed to initialize {model_id}: {e}")
                
    def _apply_rate_limit(self):
        """Apply rate limiting to API calls"""
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        
        if time_since_last < (1 / RATE_LIMITS["requests_per_second"]):
            sleep_time = (1 / RATE_LIMITS["requests_per_second"]) - time_since_last
            time.sleep(sleep_time)
            
        self.last_request_time = time.time()
        
    def _prepare_image(self, image_path: str) -> Image.Image:
        """Load and prepare image for processing"""
        image = Image.open(image_path)
        
        # Convert to RGB if necessary
        if image.mode not in ('RGB', 'RGBA'):
            image = image.convert('RGB')
            
        # Resize if too large (max 3072x3072 for generation)
        max_size = 3072
        if image.width > max_size or image.height > max_size:
            image.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
            
        return image
        
    def _encode_image(self, image: Image.Image) -> str:
        """Encode image to base64 for API"""
        buffer = io.BytesIO()
        image.save(buffer, format='PNG')
        return base64.b64encode(buffer.getvalue()).decode('utf-8')
        
    def process_restoration(
        self,
        image_path: str,
        prompt: str,
        config: Optional[ProcessingConfig] = None
    ) -> Tuple[Optional[Image.Image], Dict[str, Any]]:
        """
        Process image restoration using appropriate Gemini model
        
        Args:
            image_path: Path to input image
            prompt: Restoration prompt
            config: Processing configuration
            
        Returns:
            Tuple of (processed_image, metadata)
        """
        if not config:
            config = ProcessingConfig()
            
        metadata = {
            "status": "processing",
            "model": MODELS[config.model],
            "start_time": time.time()
        }
        
        try:
            # Apply rate limiting
            self._apply_rate_limit()
            
            # Prepare image
            input_image = self._prepare_image(image_path)
            
            # Select model based on task
            model = self.models.get(config.model)
            if not model:
                raise ValueError(f"Model {config.model} not available")
                
            # Prepare generation config
            generation_config = genai.types.GenerationConfig(
                temperature=config.temperature,
                top_p=config.top_p,
                max_output_tokens=config.max_tokens
            )
            
            # For image generation tasks (Nano Banana)
            if config.model == "generation":
                # Combine image and text prompt for generation
                response = model.generate_content(
                    [input_image, prompt],
                    generation_config=generation_config,
                    safety_settings=config.safety_settings
                )
                
                # Extract generated image from response
                if response.parts and len(response.parts) > 0:
                    for part in response.parts:
                        if hasattr(part, 'inline_data') and part.inline_data:
                            if part.inline_data.mime_type and part.inline_data.mime_type.startswith('image'):
                                # Get image data (it's already raw bytes, not base64)
                                image_data = part.inline_data.data
                                output_image = Image.open(io.BytesIO(image_data))
                                
                                # Save the generated image
                                output_path = f"/tmp/generated_{int(time.time())}.png"
                                output_image.save(output_path)
                                
                                metadata["status"] = "completed"
                                metadata["processing_time"] = time.time() - metadata["start_time"]
                                metadata["output_path"] = output_path
                                
                                return output_path, metadata
                            
            # For understanding/analysis tasks
            else:
                response = model.generate_content(
                    [input_image, prompt],
                    generation_config=generation_config
                )
                
                # Return analysis text
                metadata["status"] = "completed"
                metadata["processing_time"] = time.time() - metadata["start_time"]
                metadata["analysis"] = response.text
                
                return None, metadata
                
        except Exception as e:
            logger.error(f"Processing failed: {e}")
            metadata["status"] = "failed"
            metadata["error"] = str(e)
            metadata["processing_time"] = time.time() - metadata["start_time"]
            
        return None, metadata
        
    def process_batch(
        self,
        images: List[str],
        prompt: str,
        config: Optional[ProcessingConfig] = None
    ) -> List[Tuple[Optional[Image.Image], Dict[str, Any]]]:
        """Process multiple images with the same prompt"""
        results = []
        
        for image_path in images:
            result = self.process_restoration(image_path, prompt, config)
            results.append(result)
            
        return results
        
    def process_from_airtable(
        self,
        record_id: str,
        table_name: str = "PhotoGallery"
    ) -> Dict[str, Any]:
        """Process image directly from Airtable record"""
        if not self.airtable:
            raise ValueError("Airtable not configured")
            
        try:
            # Fetch record
            table = self.airtable.table(self.base_id, table_name)
            record = table.get(record_id)
            
            # Extract image and prompt
            attachments = record["fields"].get("Attachments", [])
            if not attachments:
                raise ValueError("No image found in record")
                
            image_url = attachments[0]["url"]
            
            # Get selected prompt
            prompt_ids = record["fields"].get("Selected Prompt", [])
            if prompt_ids:
                prompts_table = self.airtable.table(self.base_id, "Prompts")
                prompt_record = prompts_table.get(prompt_ids[0])
                prompt_text = prompt_record["fields"].get("Prompt Template", "")
                category = prompt_record["fields"].get("Prompt Category", "")
                config = ProcessingConfig.from_prompt_category(category)
            else:
                prompt_text = "Restore and enhance this vintage photograph"
                config = ProcessingConfig()
                
            # Download image
            import requests
            response = requests.get(image_url)
            image = Image.open(io.BytesIO(response.content))
            
            # Save temporary file
            temp_path = f"/tmp/{record_id}.png"
            image.save(temp_path)
            
            # Process image
            result_image, metadata = self.process_restoration(
                temp_path,
                prompt_text,
                config
            )
            
            # Update Airtable record
            if result_image:
                # Save result image
                result_path = f"/tmp/{record_id}_result.png"
                result_image.save(result_path)
                
                # Update record status
                table.update(record_id, {
                    "Status": "Complete",
                    "Processing Completed": time.strftime("%Y-%m-%dT%H:%M:%S.000Z")
                })
                
                metadata["record_id"] = record_id
                metadata["result_path"] = result_path
                
            else:
                table.update(record_id, {
                    "Status": "Failed",
                    "Error Message": metadata.get("error", "Unknown error")
                })
                
            # Clean up temp file
            os.remove(temp_path)
            
            return metadata
            
        except Exception as e:
            logger.error(f"Airtable processing failed: {e}")
            return {
                "status": "failed",
                "error": str(e),
                "record_id": record_id
            }


# Utility functions
def create_processor(
    api_key: Optional[str] = None,
    airtable_config: Optional[Dict] = None
) -> GeminiImageProcessor:
    """Factory function to create processor instance"""
    if not api_key:
        api_key = os.getenv("GEMINI_API_KEY")
        
    if not api_key:
        raise ValueError("GEMINI_API_KEY not found")
        
    return GeminiImageProcessor(api_key, airtable_config)


def process_single_image(
    image_path: str,
    prompt: str,
    output_path: str,
    category: str = "Restoration"
) -> bool:
    """Convenience function for single image processing"""
    try:
        processor = create_processor()
        config = ProcessingConfig.from_prompt_category(category)
        
        result_image, metadata = processor.process_restoration(
            image_path,
            prompt,
            config
        )
        
        if result_image and metadata["status"] == "completed":
            result_image.save(output_path)
            logger.info(f"Saved result to {output_path}")
            return True
            
    except Exception as e:
        logger.error(f"Processing failed: {e}")
        
    return False


if __name__ == "__main__":
    # Example usage
    import argparse
    
    parser = argparse.ArgumentParser(description="Gemini Image Processor")
    parser.add_argument("input", help="Input image path")
    parser.add_argument("output", help="Output image path")
    parser.add_argument("--prompt", default="Restore and enhance this vintage photograph")
    parser.add_argument("--category", default="Restoration", 
                       choices=["Restoration", "Colorization", "Enhancement", "Creative Remake"])
    
    args = parser.parse_args()
    
    success = process_single_image(
        args.input,
        args.prompt,
        args.output,
        args.category
    )
    
    if success:
        print(f"✓ Processed {args.input} -> {args.output}")
    else:
        print(f"✗ Failed to process {args.input}")