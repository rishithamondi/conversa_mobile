import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface HistoryEntry {
  id: number;
  name: string;
  type: 'Text to Speech' | 'Speech to Text';
  submitted: string;
  time: string;
  status: 'Completed' | 'Pending' | 'Failed';
}

interface HistoryState {
  historyData: HistoryEntry[];
  loadHistory: () => Promise<void>;
  addEntry: (entry: HistoryEntry) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const STORAGE_KEY = '@conversa_history';

export const useHistoryStore = create<HistoryState>((set, get) => ({
  historyData: [],

  loadHistory: async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        set({ historyData: JSON.parse(data) });
      }
    } catch (e) {
      console.error('Failed to load history', e);
    }
  },

  addEntry: async (entry) => {
    try {
      const current = get().historyData;
      const newHistory = [entry, ...current];
      set({ historyData: newHistory });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
    } catch (e) {
      console.error('Failed to save history entry', e);
    }
  },

  clearHistory: async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      set({ historyData: [] });
    } catch (e) {
      console.error('Failed to clear history', e);
    }
  }
}));
