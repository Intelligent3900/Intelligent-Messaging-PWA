
import { ApiResponse, Message, UserSettings } from './types';

class ApiService {
  private static instance: ApiService;
  private baseUrl = 'https://v0-new-conversation-intelligent3900s-projects.vercel.app/api/messages?retrieve=true';
  private authToken?: string;
  private bypassKey = 'fnaShBFeVz2cqc3TYpvAOpWgLevv23kq';

  private constructor() {}

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  updateSettings(settings: Partial<UserSettings>) {
    if (settings.apiEndpoint) {
      this.baseUrl = settings.apiEndpoint;
    }
    if (settings.authToken) {
      this.authToken = settings.authToken;
    }
    if (settings.bypassKey) {
      this.bypassKey = settings.bypassKey;
    }
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'x-vercel-protection-bypass': this.bypassKey,
    };

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    return headers;
  }

  async fetchMessages(): Promise<ApiResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.warn('API request timeout, aborting...');
      controller.abort();
    }, 15000); // 15 second timeout

    try {
      // Use our proxy route to avoid CORS issues
      const proxyUrl = '/api/proxy/messages';
      console.log('Fetching messages via proxy:', proxyUrl);
      console.log('Using headers:', this.getHeaders());
      
      const response = await fetch(proxyUrl, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-cache',
        signal: controller.signal,
      });

      console.log('Proxy response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Proxy API error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      console.log('Proxy API response success, message count:', data?.messages?.length || 0);
      
      return {
        success: true,
        messages: data?.messages || [],
      };
    } catch (error) {
      console.error('API fetch error:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Unknown error occurred';
      
      if (error instanceof Error && error.name === 'AbortError') {
        errorMessage = 'Request timeout: The server took too long to respond. Please try again.';
      } else if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        errorMessage = 'Network error: Unable to reach the API server. Please check your internet connection.';
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        error: errorMessage,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async markMessageAsRead(messageId: string): Promise<boolean> {
    try {
      // This would typically send a PATCH request to mark message as read
      // For now, we'll handle this locally in the database
      return true;
    } catch (error) {
      console.error('Mark read error:', error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const result = await this.fetchMessages();
      return result.success;
    } catch {
      return false;
    }
  }
}

export default ApiService;
