import { create } from 'zustand';
import { WsConnectionStatus, WsTranslateEngine, WsTranslateIncoming } from '../models/types/translate.types';
import { TranslateSocket } from '../models/services/websocket/TranslateSocket';
import { API_BASE_URL, ENDPOINTS } from '../constants/api';
import { SecureStorageService } from '../models/services/SecureStorageService';

interface TranslateState {
  // Connection State
  connectionStatus: WsConnectionStatus;
  error: string | null;

  // Translation Session State
  sourceText: string;
  translatedText: string;
  streamingText: string;
  sourceLang: string;
  targetLang: string;
  engine: WsTranslateEngine;
  msgId: number;
  // Web: freshStreamRef — true when first delta of a new request arrives.
  // The first token replaces the previous translation; subsequent tokens append.
  isFreshStream: boolean;
  // Detected source language from 'done' frame (source_lang field)
  detectedLang: string | null;

  // Actions
  connect: (apiKey: string) => void;
  disconnect: () => void;
  translate: (text: string) => void;
  translateHttp: (text: string, sourceLang: string, targetLang: string, engine?: string) => Promise<void>;
  setEngine: (engine: WsTranslateEngine) => void;
  setTargetLang: (lang: string) => void;
  setSourceLang: (lang: string) => void;
  setSourceText: (text: string) => void;
  clearState: () => void;
}

export const useTranslateStore = create<TranslateState>((set, get) => ({
  connectionStatus: 'disconnected',
  error: null,

  sourceText: '',
  translatedText: '',
  streamingText: '',
  sourceLang: 'auto',
  // Web default: 'es' (Spanish)
  targetLang: 'es',
  // Web default: 'api' 
  engine: 'api',
  msgId: 0,
  isFreshStream: false,
  detectedLang: null,

  connect: (apiKey) => {
    // Prevent duplicate connection attempts
    const { connectionStatus } = get();
    if (connectionStatus === 'connected' || connectionStatus === 'connecting') return;

    set({ connectionStatus: 'connecting', error: null });

    TranslateSocket.connect(apiKey, {
      onOpen: () => {
        set({ connectionStatus: 'connected', error: null });
      },
      onClose: () => {
        set({ connectionStatus: 'disconnected' });
      },
      onReconnecting: () => {
        set({ connectionStatus: 'reconnecting' });
      },
      onMessage: (frame: WsTranslateIncoming) => {
        const { msgId, isFreshStream } = get();

        // Web: accepts anything newer than lastAppliedId (not exact match only).
        // We accept if frame.id >= msgId - 1 to tolerate in-flight overlap.
        if (frame.id !== undefined && frame.id < msgId) return;
        if (frame.type === 'pong') return;

        if (frame.type === 'delta') {
          // Web freshStreamRef: first delta replaces the old translation.
          // Subsequent deltas append.
          if (isFreshStream) {
            set({ streamingText: frame.content ?? '', isFreshStream: false });
          } else {
            set((state) => ({
              streamingText: state.streamingText + (frame.content ?? '')
            }));
          }
        } else if (frame.type === 'done') {
          // Web: setTranslatedText(msg.translation); setIsTranslating(false);
          // Web: if (msg.source_lang && cur.sourceLang === 'auto') setDetectedLang(msg.source_lang)
          set((state) => ({
            translatedText: frame.translation ?? state.streamingText,
            streamingText: '',
            isFreshStream: false,
            detectedLang: frame.source_lang && state.sourceLang === 'auto' ? frame.source_lang : state.detectedLang,
          }));
        } else if (frame.type === 'error') {
          set({ error: frame.message ?? 'Unknown translation error occurred.', streamingText: '' });
        }
      },
      onError: (err) => {
        set({ error: err, connectionStatus: 'disconnected' });
      },
    });
  },

  disconnect: () => {
    TranslateSocket.disconnect();
    set({ connectionStatus: 'disconnected' });
  },

  translate: (text) => {
    const { targetLang, sourceLang, engine, msgId, connectionStatus } = get();

    if (!text.trim()) return;

    // Web: if WS is down fall back to HTTP translate
    if (connectionStatus !== 'connected') {
      const apiKey_p = SecureStorageService.getApiKey();
      apiKey_p.then(apiKey => {
        if (apiKey) {
          get().translateHttp(text, sourceLang, targetLang, 'llm');
        } else {
          set({ error: 'Cannot translate: Service is not connected.' });
        }
      });
      return;
    }

    const nextId = msgId + 1;

    set({
      msgId: nextId,
      sourceText: text,
      streamingText: '',
      // Web freshStreamRef: mark that the NEXT delta frame should replace, not append
      isFreshStream: true,
      translatedText: get().translatedText, // keep old text visible until first delta (subtitle style)
      error: null,
    });

    // Web: engine 'api' for instant; 'llm' for refine; live/voice map to 'llm'
    const wsEngine: string = (engine === 'live' || engine === 'voice') ? 'llm' : engine;

    // Web payload: { type, id, text, target_lang, engine, source_lang? }
    const payload: any = {
      type: 'translate',
      id: nextId,
      text,
      target_lang: targetLang,
      engine: wsEngine,
    };

    // Web: only adds source_lang when not 'auto'
    if (sourceLang && sourceLang !== 'auto') {
      payload.source_lang = sourceLang;
    }

    TranslateSocket.send(payload);
  },

  // Web: translateText(apiKey, text, source, target, engine) → POST /api/translate
  // Used when WS is unavailable (voice fallback, or manual translate with WS down)
  translateHttp: async (text, sourceLang, targetLang, engine = 'api') => {
    set({ error: null });
    try {
      const apiKey = await SecureStorageService.getApiKey();
      if (!apiKey) throw new Error('API Key required');

      const body: any = { text, target_lang: targetLang, engine };
      if (sourceLang && sourceLang !== 'auto') {
        body.source_lang = sourceLang;
      }

      const res = await fetch(`${API_BASE_URL}/api/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.detail || `HTTP ${res.status}`);
      }

      const data = await res.json();
      // Web: const result = res?.translation || res?.translated_text || res?.result || ''
      const result = data?.translation || data?.translated_text || data?.result || '';
      if (result) {
        set({ translatedText: result });
      }
    } catch (e: any) {
      set({ error: e.message || 'HTTP translation failed.' });
    }
  },

  setEngine: (engine) => set({ engine }),
  setTargetLang: (targetLang) => set({ targetLang }),
  setSourceLang: (sourceLang) => set({ sourceLang }),
  setSourceText: (sourceText) => set({ sourceText }),
  clearState: () => set({
    sourceText: '', translatedText: '', streamingText: '',
    error: null, msgId: 0, isFreshStream: false, detectedLang: null
  }),
}));
