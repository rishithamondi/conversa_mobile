import { create } from 'zustand';
import { PrefsStorageService, ThemeType } from '../models/services/PrefsStorageService';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
}

interface AppState {
  isGlobalLoading: boolean;
  theme: ThemeType;
  toasts: ToastMessage[];

  // Actions
  setGlobalLoading: (isLoading: boolean) => void;
  loadPreferences: () => Promise<void>;
  setTheme: (theme: ThemeType) => Promise<void>;
  addToast: (message: string, type?: 'info' | 'success' | 'error') => void;
  removeToast: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  isGlobalLoading: false,
  theme: 'system',
  toasts: [],

  setGlobalLoading: (isLoading) => set({ isGlobalLoading: isLoading }),

  loadPreferences: async () => {
    try {
      const savedTheme = await PrefsStorageService.getTheme();
      if (savedTheme) {
        set({ theme: savedTheme });
      }
    } catch (e) {
      console.error('[useAppStore] Failed to load preferences', e);
    }
  },

  setTheme: async (theme) => {
    try {
      await PrefsStorageService.saveTheme(theme);
      set({ theme });
    } catch (e) {
      console.error('[useAppStore] Failed to save theme', e);
    }
  },

  addToast: (message, type = 'info') => {
    // Generate a simple unique ID
    const id = Math.random().toString(36).substring(2, 9);
    
    set((state) => ({
      toasts: [...state.toasts, { id, message, type }]
    }));
    
    // Auto-remove the toast after 3 seconds
    setTimeout(() => {
      get().removeToast(id);
    }, 3000);
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter(t => t.id !== id)
    }));
  }
}));
