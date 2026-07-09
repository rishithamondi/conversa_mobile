import { apiClient } from './apiClient';
import { ENDPOINTS } from '../../constants/api';
import { AuthResponse, ProfileResponse } from '../types/auth.types';

export const authService = {
  signup: async (email: string, password: string): Promise<void> => {
    await apiClient.post(ENDPOINTS.AUTH.SIGNUP, { email, password }, { authType: 'none' });
  },

  verifyOtp: async (email: string, otp_code: string): Promise<{ message: string; verified: boolean }> => {
    const { data } = await apiClient.post<{ message: string; verified: boolean }>(
      ENDPOINTS.AUTH.VERIFY_OTP, 
      { email, otp_code }, 
      { authType: 'none' }
    );
    return data;
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>(
      ENDPOINTS.AUTH.LOGIN, 
      { email, password }, 
      { authType: 'none' }
    );
    return data;
  },

  getProfile: async (): Promise<ProfileResponse> => {
    const { data } = await apiClient.get<ProfileResponse>(
      ENDPOINTS.AUTH.PROFILE, 
      { authType: 'bearer' }
    );
    return data;
  },
};
