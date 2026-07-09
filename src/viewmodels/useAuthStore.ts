import { create } from 'zustand';
import { authService } from '../models/services/authService';
import { SecureStorageService } from '../models/services/SecureStorageService';
import { ProfileResponse } from '../models/types/auth.types';

interface AuthState {
  user: ProfileResponse | null;
  isLoading: boolean;
  isRestoring: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  verifyOtp: (email: string, otp_code: string) => Promise<void>;
  restoreSession: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: false,
  isRestoring: true,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const authData = await authService.login(email, password);
      await SecureStorageService.saveAccessToken(authData.access_token);
      await SecureStorageService.saveApiKey(authData.api_key);
      
      const profileData = await authService.getProfile();
      // Inject api_key into user profile like the web frontend does
      set({ 
        user: { ...profileData, api_key: authData.api_key || profileData.api_key }, 
        isLoading: false 
      });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  signup: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      await authService.signup(email, password);
      set({ isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  verifyOtp: async (email, otp_code) => {
    set({ isLoading: true, error: null });
    try {
      await authService.verifyOtp(email, otp_code);
      set({ isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  restoreSession: async () => {
    set({ isRestoring: true, error: null });
    try {
      const token = await SecureStorageService.getAccessToken();
      const storedApiKey = await SecureStorageService.getApiKey();

      if (!token) {
        set({ user: null, isRestoring: false });
        return;
      }

      const profileData = await authService.getProfile();
      set({ 
        user: { ...profileData, api_key: storedApiKey || profileData.api_key }, 
        isRestoring: false 
      });
    } catch (error: any) {
      // If restore fails (e.g. token expired), cleanly sign out the user
      console.warn('[useAuthStore] Session restore failed:', error.message);
      await SecureStorageService.clearCredentials();
      set({ user: null, isRestoring: false });
    }
  },

  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      await SecureStorageService.clearCredentials();
      set({ user: null, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
