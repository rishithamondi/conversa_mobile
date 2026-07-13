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
      let result = await voiceService.textToSpeech(text, selectedVoice);

      if (result && result.status === 'queued' && result.job_id) {
        const deadline = Date.now() + 180000; // 3 minutes timeout
        let pollDelay = 500;
        while (result.status === 'queued' || result.status === 'processing') {
          if (Date.now() > deadline) {
            throw new Error('TTS job timed out after 3 minutes. Please try again.');
          }
          await new Promise(resolve => setTimeout(resolve, pollDelay));
          pollDelay = Math.min(pollDelay * 1.5, 1500);
          result = await voiceService.getJobStatus(result.job_id!, 'tts');
          if (result.status === 'failed') {
            throw new Error(result.error || 'Async TTS synthesis failed on worker.');
          }
        }
      }

      set({ ttsResult: result, ttsRequestState: 'success' });
    } catch (e: any) {
      set({ error: e.message, ttsRequestState: 'error' });
    }
  },

  runStt: async (fileUri, mimeType, filename, language = 'auto') => {
    set({ recordingState: 'uploading', error: null, sttTranscript: null });
    
    try {
      set({ recordingState: 'transcribing' });
      let result = await voiceService.speechToText(fileUri, mimeType, filename, language);
      
      if (result && result.status === 'queued' && result.job_id) {
        const deadline = Date.now() + 180000; // 3 minutes timeout
        let pollDelay = 500;
        while (result.status === 'queued' || result.status === 'processing') {
          if (Date.now() > deadline) {
            throw new Error('STT job timed out after 3 minutes. Please try again.');
          }
          await new Promise(resolve => setTimeout(resolve, pollDelay));
          pollDelay = Math.min(pollDelay * 1.5, 1500);
          result = await voiceService.getJobStatus(result.job_id!, 'stt');
          if (result.status === 'failed') {
            throw new Error(result.error || 'Async STT transcription failed on worker.');
          }
        }
      }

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
