export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://aiservices.dexaitech.com').trim();
export const WS_BASE_URL = (process.env.EXPO_PUBLIC_WS_BASE_URL || 'wss://aiservices.dexaitech.com').trim();

export const ENDPOINTS = {
  AUTH: {
    SIGNUP: '/signup',
    VERIFY_OTP: '/verify-otp',
    LOGIN: '/login',
    PROFILE: '/profile',
  },
  CHAT: {
    CONVERSATIONS: '/conversations',
    STREAM: '/api/chat',
  },
  VOICE: {
    GET_VOICES: '/voices',
    TTS: '/text-to-speech',
    STT: '/speech-to-text',
    FAST_TTS: '/api/voice/tts',
    FAST_STT: '/api/voice/stt',
  },
  WS: {
    TRANSLATE: '/ws/translate',
    VOICE_TRANSLATE: '/ws/voice-translate',
  }
} as const;
