import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { io, Socket } from 'socket.io-client';

// Types
export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  parameters: Record<string, any>;
  estimatedTime: number;
  complexity: 'simple' | 'moderate' | 'complex';
  tags: string[];
}

export interface ProcessingJob {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  originalImage: string;
  processedImage?: string;
  workflow: WorkflowTemplate;
  createdAt: string;
  completedAt?: string;
  error?: string;
  metadata: {
    fileSize: number;
    dimensions: { width: number; height: number };
    format: string;
  };
}

export interface UploadResponse {
  jobId: string;
  uploadUrl: string;
  message: string;
}

export interface BatchProcessRequest {
  images: File[];
  workflowId: string;
  parameters?: Record<string, any>;
}

class ApiClient {
  private api: AxiosInstance;
  private socket: Socket | null = null;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    
    this.api = axios.create({
      baseURL: `${this.baseURL}/api`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => {
        console.log(`API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error('API Response Error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  // WebSocket connection for real-time updates
  connectWebSocket(): Socket {
    if (!this.socket) {
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3000';
      this.socket = io(wsUrl, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect', () => {
        console.log('WebSocket connected');
      });

      this.socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
      });

      this.socket.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    }

    return this.socket;
  }

  disconnectWebSocket(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Workflow Templates
  async getWorkflowTemplates(): Promise<WorkflowTemplate[]> {
    try {
      const response: AxiosResponse<WorkflowTemplate[]> = await this.api.get('/workflows/templates');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch workflow templates:', error);
      // Return mock data for development
      return this.getMockWorkflowTemplates();
    }
  }

  async getWorkflowTemplate(id: string): Promise<WorkflowTemplate> {
    try {
      const response: AxiosResponse<WorkflowTemplate> = await this.api.get(`/workflows/templates/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch workflow template ${id}:`, error);
      throw error;
    }
  }

  // Image Upload
  async uploadImage(file: File, workflowId: string, parameters?: Record<string, any>): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('workflowId', workflowId);
    
    if (parameters) {
      formData.append('parameters', JSON.stringify(parameters));
    }

    try {
      const response: AxiosResponse<UploadResponse> = await this.api.post('/processing/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to upload image:', error);
      throw error;
    }
  }

  // Batch Processing
  async uploadBatch(request: BatchProcessRequest): Promise<UploadResponse[]> {
    const formData = new FormData();
    
    request.images.forEach((file, index) => {
      formData.append(`images`, file);
    });
    
    formData.append('workflowId', request.workflowId);
    
    if (request.parameters) {
      formData.append('parameters', JSON.stringify(request.parameters));
    }

    try {
      const response: AxiosResponse<UploadResponse[]> = await this.api.post('/processing/batch', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // Longer timeout for batch uploads
      });
      return response.data;
    } catch (error) {
      console.error('Failed to upload batch:', error);
      throw error;
    }
  }

  // Job Management
  async getJob(jobId: string): Promise<ProcessingJob> {
    try {
      const response: AxiosResponse<ProcessingJob> = await this.api.get(`/processing/jobs/${jobId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch job ${jobId}:`, error);
      throw error;
    }
  }

  async getJobs(limit = 50, offset = 0): Promise<ProcessingJob[]> {
    try {
      const response: AxiosResponse<ProcessingJob[]> = await this.api.get('/processing/jobs', {
        params: { limit, offset }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
      return [];
    }
  }

  async cancelJob(jobId: string): Promise<void> {
    try {
      await this.api.post(`/processing/jobs/${jobId}/cancel`);
    } catch (error) {
      console.error(`Failed to cancel job ${jobId}:`, error);
      throw error;
    }
  }

  async retryJob(jobId: string): Promise<void> {
    try {
      await this.api.post(`/processing/jobs/${jobId}/retry`);
    } catch (error) {
      console.error(`Failed to retry job ${jobId}:`, error);
      throw error;
    }
  }

  // Download Results
  async downloadResult(jobId: string, format: 'original' | 'processed' = 'processed'): Promise<Blob> {
    try {
      const response: AxiosResponse<Blob> = await this.api.get(`/processing/jobs/${jobId}/download`, {
        params: { format },
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error(`Failed to download result for job ${jobId}:`, error);
      throw error;
    }
  }

  // Health Check
  async healthCheck(): Promise<{ status: string; version: string }> {
    try {
      const response = await this.api.get('/health');
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error);
      throw error;
    }
  }

  // Mock data for development
  private getMockWorkflowTemplates(): WorkflowTemplate[] {
    return [
      {
        id: '1',
        name: 'Photo Restoration',
        description: 'Basic photo restoration for scratches, tears, and fading',
        category: 'restoration',
        parameters: {
          scratchRepair: true,
          colorCorrection: true,
          noiseReduction: true,
        },
        estimatedTime: 300,
        complexity: 'moderate',
        tags: ['restoration', 'repair', 'vintage'],
      },
      {
        id: '2',
        name: 'Colorization',
        description: 'Add realistic colors to black and white photos',
        category: 'enhancement',
        parameters: {
          skinToneDetection: true,
          naturalColors: true,
          preserveOriginal: true,
        },
        estimatedTime: 600,
        complexity: 'complex',
        tags: ['colorization', 'enhancement', 'artistic'],
      },
      {
        id: '3',
        name: 'Super Resolution',
        description: 'Enhance image resolution and clarity',
        category: 'enhancement',
        parameters: {
          upscaleFactor: 4,
          sharpening: true,
          detailEnhancement: true,
        },
        estimatedTime: 180,
        complexity: 'simple',
        tags: ['upscaling', 'resolution', 'clarity'],
      },
      {
        id: '4',
        name: 'Damage Repair',
        description: 'Repair severe damage including tears, stains, and missing parts',
        category: 'restoration',
        parameters: {
          tearRepair: true,
          stainRemoval: true,
          contentInpainting: true,
        },
        estimatedTime: 900,
        complexity: 'complex',
        tags: ['repair', 'damage', 'reconstruction'],
      }
    ];
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
export default apiClient;