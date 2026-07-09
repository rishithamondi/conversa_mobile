import { AxiosError } from 'axios';

export const parseApiError = (error: unknown): string => {
  if (error instanceof AxiosError) {
    if (error.response?.data) {
      const data = error.response.data as any;
      // Handle FastAPI validation array
      if (Array.isArray(data.detail)) {
        return data.detail.map((d: any) => d.msg).join(', ');
      }
      // Handle standard FastAPI detail string or custom message
      return data.detail || data.message || `HTTP Error ${error.response.status}`;
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};
