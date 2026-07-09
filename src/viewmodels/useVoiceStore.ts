import { create } from 'zustand';
import { voiceService } from '../models/services/voiceService';
import { Voice, AudioResponse } from '../models/types/voice.types';

export type RecordingState = 'idle' | 'recording' | 'stopping' | 'uploading' | 'transcribing' | 'error';
export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'stopped' | 'error';
export type RequestState = 'idle' | 'loading' | 'success' | 'error';

interface VoiceState {
  // Core Data
  voices: Voice[];
  selectedVoice: string;
  ttsResult: AudioResponse | null;
  sttTranscript: string | null;

  // Explicit State Machines
  voiceListState: RequestState;
  ttsRequestState: RequestState;
  recordingState: RecordingState;
  playbackState: PlaybackState;

  // General Error string
  error: string | null;

  // Network Actions
  loadVoices: () => Promise<void>;
  setSelectedVoice: (voiceId: string) => void;
  runTts: (text: string) => Promise<void>;
  runStt: (fileUri: string, mimeType: string, filename: string, language?: string) => Promise<void>;
  
  // State Machine Setters (Hooks coordinate with these)
  setRecordingState: (state: RecordingState, errorMsg?: string) => void;
  setPlaybackState: (state: PlaybackState, errorMsg?: string) => void;
  
  clearResults: () => void;
}

export const useVoiceStore = create<VoiceState>((set, get) => ({
  voices: [],
  selectedVoice: 'divya', // Default ConversaAI voice
  ttsResult: null,
  sttTranscript: null,

  voiceListState: 'idle',
  ttsRequestState: 'idle',
  recordingState: 'idle',
  playbackState: 'idle',

  error: null,

  loadVoices: async () => {
    set({ voiceListState: 'loading', error: null });
    try {
      const data = await voiceService.getVoices();
      set({ voices: data.voices, voiceListState: 'success' });
    } catch (e: any) {
      set({ error: e.message, voiceListState: 'error' });
    }
  },

  setSelectedVoice: (voiceId) => set({ selectedVoice: voiceId }),

  runTts: async (text) => {
    set({ ttsRequestState: 'loading', error: null, ttsResult: null });
    try {
      const { selectedVoice } = get();
      const result = await voiceService.textToSpeech(text, selectedVoice);
      set({ ttsResult: result, ttsRequestState: 'success' });
    } catch (e: any) {
      set({ error: e.message, ttsRequestState: 'error' });
    }
  },

  runStt: async (fileUri, mimeType, filename, language = 'auto') => {
    // Transition to uploading before firing the fetch request
    set({ recordingState: 'uploading', error: null, sttTranscript: null });
    
    try {
      // In a strict HTTP request, upload & transcription happen sequentially in the same POST call
      // We assume it shifts to transcribing immediately.
      set({ recordingState: 'transcribing' });
      
      const result = await voiceService.speechToText(fileUri, mimeType, filename, language);
      
      // Web: const transcript = result?.detail ?? result?.transcript ?? result?.text
      // /speech-to-text returns { detail } as the transcript field.
      const transcript = result?.detail ?? (result as any)?.transcript ?? (result as any)?.text ?? '';
      
      set({ 
        sttTranscript: transcript || 'No transcription returned.', 
        recordingState: 'idle' 
      });
    } catch (e: any) {
      set({ error: e.message, recordingState: 'error' });
    }
  },

  setRecordingState: (state, errorMsg) => {
    set((prev) => ({ 
      recordingState: state, 
      error: errorMsg ?? prev.error 
    }));
  },

  setPlaybackState: (state, errorMsg) => {
    set((prev) => ({ 
      playbackState: state, 
      error: errorMsg ?? prev.error 
    }));
  },

  clearResults: () => set({ 
    ttsResult: null, 
    sttTranscript: null, 
    error: null,
    recordingState: 'idle',
    playbackState: 'idle',
    ttsRequestState: 'idle'
  }),
}));
