import axios, { InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../../constants/api';
import { SecureStorageService } from './SecureStorageService';
import { parseApiError } from '../../utils/errorParser';

// Module augmentation to extend Axios config strongly typed
declare module 'axios' {
  export interface AxiosRequestConfig {
    authType?: 'bearer' | 'api-key' | 'none';
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Injects authentication headers dynamically based on config
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const authType = config.authType;

    if (authType === 'bearer') {
      const token = await SecureStorageService.getAccessToken();
      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
      }
    } else if (authType === 'api-key') {
      const apiKey = await SecureStorageService.getApiKey();
      if (apiKey) {
        config.headers.set('x-api-key', apiKey);
      }
    }

    console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
    console.log(`[API Headers]`, JSON.stringify(config.headers));
    if (config.data) console.log(`[API Payload]`, JSON.stringify(config.data).substring(0, 200));

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Centralized error handling
apiClient.interceptors.response.use(
  (response) => {
    console.log(`[API Response] ${response.status} ${response.config.url}`);
    // console.log(`[API Response Body]`, JSON.stringify(response.data).substring(0, 200));
    return response;
  },
  (error) => {
    console.error(`[API Error] ${error.response?.status} ${error.config?.url}`);
    console.error(`[API Error Body]`, JSON.stringify(error.response?.data));
    const errorMessage = parseApiError(error);
    return Promise.reject(new Error(errorMessage));
  }
);
