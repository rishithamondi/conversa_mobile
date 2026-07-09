# Conversa AI — Mobile App Architecture
### Complete Team Reference | Expo + TypeScript + MVVM + WebSocket

> **Status:** Approved Architecture  
> **Target Platforms:** iOS + Android (Expo Managed Workflow)  
> **Backend:** `https://aiservices.dexaitech.com` (same as web)  
> **Bundle ID:** `com.dexaitech.conversa`  
> **App Name:** Conversa AI

---

## Table of Contents
1. [Tech Stack & Decisions](#1-tech-stack--decisions)
2. [MVVM Pattern Explained](#2-mvvm-pattern-explained)
3. [Project Bootstrap](#3-project-bootstrap)
4. [Directory Structure](#4-directory-structure)
5. [Layer 1 — Model (Types + Services)](#5-layer-1--model-types--services)
6. [Layer 2 — ViewModel (Zustand Stores)](#6-layer-2--viewmodel-zustand-stores)
7. [Layer 3 — View (Screens + Components)](#7-layer-3--view-screens--components)
8. [Navigation & Auth Guard](#8-navigation--auth-guard)
9. [WebSocket Architecture](#9-websocket-architecture)
10. [SSE Streaming (Chat)](#10-sse-streaming-chat)
11. [Audio (TTS / STT)](#11-audio-tts--stt)
12. [Error Handling Strategy](#12-error-handling-strategy)
13. [Environment Configuration](#13-environment-configuration)
14. [Naming Conventions](#14-naming-conventions)
15. [Coding Rules](#15-coding-rules)
16. [Git Branching](#16-git-branching)
17. [Backend API Cheatsheet](#17-backend-api-cheatsheet)

---

## 1. Tech Stack & Decisions

| Concern | Library | Why |
|---|---|---|
| **App Framework** | Expo SDK ~52 (Managed) | Zero native config, OTA updates, universal builds |
| **Language** | TypeScript (strict) | End-to-end type safety across all layers |
| **Navigation** | Expo Router v4 | File-based routing, mirrors web URL structure |
| **State Management** | Zustand v5 | No boilerplate, TypeScript-native, no Context Provider hell |
| **HTTP Client** | Axios v1 | Interceptors for auth headers, error parsing |
| **WebSocket** | Native `WebSocket` API | Built into React Native — no extra dep needed |
| **Secure Storage** | `expo-secure-store` | AES-256 encrypted, iOS Keychain / Android Keystore |
| **Prefs Storage** | `@react-native-async-storage/async-storage` | For non-sensitive UI prefs |
| **Audio Playback** | `expo-av` | Play WAV/MP3 from TTS |
| **Audio Recording** | `expo-audio` | Record voice for STT |
| **UI Lists** | `@shopify/flash-list` | Performant virtualized list for chat messages |
| **Animations** | `react-native-reanimated` v3 | Smooth streaming animation, mic pulse |
| **Gestures** | `react-native-gesture-handler` | Required by Reanimated, bottom sheets |

---

## 2. MVVM Pattern Explained

```
┌──────────────────────────────────────────────────────────────────────────┐
│  VIEW (Screens + Components)                                             │
│  • Only renders UI                                                       │
│  • Reads state from ViewModel via Zustand selectors                      │
│  • Calls ViewModel actions (never calls services directly)               │
├──────────────────────────────────────────────────────────────────────────┤
│  VIEWMODEL (Zustand Stores)                                              │
│  • Holds reactive UI state                                               │
│  • Calls Model services to fetch/mutate data                             │
│  • Transforms raw API data into view-friendly shape                      │
├──────────────────────────────────────────────────────────────────────────┤
│  MODEL (TypeScript Types + Service Classes)                              │
│  • Pure business logic and data access                                   │
│  • No React / React Native imports — fully testable in Node              │
│  • ApiService, WebSocketService, StorageService                          │
└──────────────────────────────────────────────────────────────────────────┘
```

**Rule:** A View screen MUST NOT import from `src/models/services` directly.  
It MUST go View → ViewModel → Model.

---

## 3. Project Bootstrap

```bash
# 1. Create the Expo project
npx create-expo-app@latest conversa-mobile --template blank-typescript

# 2. Install Expo Router
npx expo install expo-router expo-linking expo-constants expo-status-bar

# 3. State + HTTP
npm install zustand@5 axios

# 4. Storage
npx expo install expo-secure-store @react-native-async-storage/async-storage

# 5. Audio
npx expo install expo-av expo-audio

# 6. UI Performance + Animations
npx expo install @shopify/flash-list react-native-reanimated react-native-gesture-handler

# 7. TypeScript config
# tsconfig.json — strict mode (see Section 13)
```

---

## 4. Directory Structure

Every file explained. No guessing.

```
conversa-mobile/
│
├── app/                                # Expo Router — screens (VIEW layer entry)
│   ├── _layout.tsx                     # Root layout: auth gate + global providers
│   ├── (auth)/                         # Unauthenticated route group
│   │   ├── _layout.tsx                 # Auth stack navigator layout
│   │   ├── login.tsx                   # Login screen
│   │   ├── signup.tsx                  # Sign-up screen
│   │   └── verify-otp.tsx              # OTP verification screen
│   │
│   └── (app)/                          # Authenticated route group
│       ├── _layout.tsx                 # Tab navigator layout
│       ├── dashboard.tsx               # Home — usage stats, quick actions
│       ├── chat/
│       │   ├── index.tsx               # Conversation list screen
│       │   └── [id].tsx                # Active conversation screen (SSE streaming)
│       ├── translate/
│       │   └── index.tsx               # Live translation (WebSocket)
│       ├── voice/
│       │   └── index.tsx               # TTS + STT tools screen
│       ├── history/
│       │   └── index.tsx               # Full conversation history
│       └── profile/
│           └── index.tsx               # User profile + API key display
│
├── src/
│   │
│   ├── models/                         # MODEL LAYER (no React deps)
│   │   │
│   │   ├── types/                      # TypeScript interfaces & DTOs
│   │   │   ├── auth.types.ts
│   │   │   ├── chat.types.ts
│   │   │   ├── voice.types.ts
│   │   │   ├── translate.types.ts
│   │   │   └── api.types.ts
│   │   │
│   │   └── services/
│   │       │
│   │       ├── api/                    # REST services (Axios)
│   │       │   ├── apiClient.ts        # Axios instance — base URL, interceptors
│   │       │   ├── authService.ts      # /signup /verify-otp /login /profile
│   │       │   ├── chatService.ts      # /conversations CRUD + /api/chat SSE
│   │       │   ├── voiceService.ts     # /text-to-speech /speech-to-text /jobs
│   │       │   ├── translateService.ts # /api/translate (REST, non-WS)
│   │       │   └── healthService.ts    # /health /api/engine-health
│   │       │
│   │       ├── websocket/              # WebSocket services
│   │       │   ├── WebSocketService.ts # Abstract base — connect, backoff, send
│   │       │   ├── TranslateSocket.ts  # /ws/translate protocol impl
│   │       │   └── VoiceTranslateSocket.ts # /ws/voice-translate protocol impl
│   │       │
│   │       └── storage/
│   │           ├── SecureStorageService.ts  # expo-secure-store wrapper
│   │           └── PrefsStorageService.ts   # AsyncStorage wrapper (theme, lang)
│   │
│   ├── viewmodels/                     # VIEWMODEL LAYER (Zustand stores)
│   │   ├── useAuthStore.ts             # auth state: user, token, login/logout
│   │   ├── useChatStore.ts             # conversations, active chat, SSE stream
│   │   ├── useTranslateStore.ts        # WS state, frames, engine toggle
│   │   ├── useVoiceStore.ts            # TTS/STT jobs, audio blob, recording state
│   │   ├── useProfileStore.ts          # profile data, usage counters
│   │   └── useAppStore.ts              # global: theme, toasts, loading overlay
│   │
│   ├── components/                     # VIEW LAYER — shared reusable components
│   │   ├── ui/                         # Design system atoms
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Loader.tsx
│   │   │   ├── Toast.tsx
│   │   │   └── Divider.tsx
│   │   ├── chat/
│   │   │   ├── MessageBubble.tsx       # User / assistant message
│   │   │   ├── StreamingBubble.tsx     # Animates incoming SSE tokens
│   │   │   └── ConversationCard.tsx    # Row in conversation list
│   │   ├── translate/
│   │   │   ├── TranslateInput.tsx      # Source text input + language picker
│   │   │   ├── TranslationResult.tsx   # Translated text with delta animation
│   │   │   └── WsStatusBar.tsx         # "Connected" / "Reconnecting..." pill
│   │   ├── voice/
│   │   │   ├── RecordButton.tsx        # Mic button with pulse animation
│   │   │   ├── AudioPlayer.tsx         # Plays TTS audio blob
│   │   │   └── VoiceJobCard.tsx        # TTS/STT job result card
│   │   └── layout/
│   │       ├── SafeContainer.tsx       # SafeAreaView + keyboard avoid wrapper
│   │       ├── AppHeader.tsx           # Consistent screen header
│   │       └── TabBarIcon.tsx          # Custom tab bar icon
│   │
│   ├── hooks/                          # Custom React hooks
│   │   ├── useSSEStream.ts             # Reads SSE response from /api/chat
│   │   ├── useAudioRecorder.ts         # expo-audio recording lifecycle
│   │   ├── useWebSocket.ts             # Generic WS status hook
│   │   └── useDebounce.ts              # Debounce input (translate trigger)
│   │
│   ├── constants/
│   │   ├── api.ts                      # BASE_URL, WS_BASE_URL, all endpoint strings
│   │   ├── theme.ts                    # colors, fontSizes, spacing, radius, shadows
│   │   └── config.ts                   # WS backoff config, timeouts, retry counts
│   │
│   └── utils/
│       ├── buildAudioUrl.ts            # Builds absolute audio URL from relative path
│       ├── sseParser.ts                # Parses text/event-stream frames
│       ├── errorParser.ts              # Maps FastAPI error shapes to user strings
│       └── formatTime.ts              # Formats timestamps for history view
│
├── assets/
│   ├── fonts/                          # Custom fonts (Inter)
│   ├── images/                         # App logo, splash art
│   └── icons/                          # Tab bar icons
│
├── .env                                # Local dev env (never commit)
├── .env.production                     # Production env
├── app.json                            # Expo config (bundle ID, version, permissions)
├── tsconfig.json
├── babel.config.js
└── package.json
```

---

## 5. Layer 1 — Model (Types + Services)

### 5.1 TypeScript Types

#### `src/models/types/auth.types.ts`
```typescript
export interface User {
  user_id: string;
  email: string;
  api_key: string;
  login_time: string;
  signout_time: string | null;
  total_processing: number;
  total_failed: number;
}

export interface LoginResponse {
  access_token: string;
  token_type: 'bearer';
  api_key: string;
  expires_in: number;
}

export interface SignupResponse {
  message: string;
}

export interface OtpResponse {
  message: string;
  verified: boolean;
}
```

#### `src/models/types/chat.types.ts`
```typescript
export type MessageRole = 'user' | 'assistant' | 'system';
export type ConversationMode = 'chat' | 'translate';

export interface Message {
  message_id: string;
  conversation_id: string;
  user_id: string;
  role: MessageRole;
  content: string;
  source_lang: string | null;
  target_lang: string | null;
  engine: string | null;
  created_at: string;
}

export interface Conversation {
  conversation_id: string;
  user_id: string;
  title: string;
  mode: ConversationMode;
  created_at: string;
  updated_at: string;
  messages?: Message[];
}

export interface ChatRequest {
  messages: { role: MessageRole; content: string }[];
  model?: string;
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

export interface SSEDelta {
  type: 'delta' | 'done' | 'error';
  content?: string;       // only on 'delta'
  message?: string;       // only on 'error'
}
```

#### `src/models/types/voice.types.ts`
```typescript
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Voice {
  id: string;
  name: string;
  gender: string;
  style: string;
  language: string;
}

export interface TtsJobResponse {
  request_id: string;
  audio_url: string;        // relative path e.g. "/audio/tts/23.wav"
  detail: string;
  processing_time: number;
  current_time: string;
}

export interface SttJobResponse {
  request_id: string;
  detail: string;           // this IS the transcript text
  audio_url: string;
  processing_time: number;
  current_time: string;
}

export interface JobStatusResponse {
  request_id: string;
  status: JobStatus;
  queue_position: number | null;
  audio_url: string | null;
  transcript: string | null;
  error_message: string | null;
  processing_time: number | null;
  created_at: string;
  completed_at: string | null;
}
```

#### `src/models/types/translate.types.ts`
```typescript
export type WsTranslateEngine = 'llm' | 'api';

// Messages sent from client → server
export interface WsTranslateOutgoing {
  type: 'translate' | 'ping';
  id?: number;
  text?: string;
  target_lang?: string;
  engine?: WsTranslateEngine;
}

// Messages received from server → client
export interface WsTranslateIncoming {
  type: 'delta' | 'done' | 'error' | 'pong';
  id?: number;
  content?: string;         // delta: partial token
  translation?: string;     // done: full result
  source_lang?: string;
  target_lang?: string;
  message?: string;         // error: description
}

export type WsConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
```

#### `src/models/types/api.types.ts`
```typescript
export interface ApiError {
  status: number;
  message: string;
}

// FastAPI validation error shape
export interface FastApiValidationError {
  detail: { msg: string; loc: string[] }[] | string;
}
```

---

### 5.2 API Client

#### `src/models/services/api/apiClient.ts`
```typescript
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { BASE_URL } from '../../../constants/api';
import { SecureStorageService } from '../storage/SecureStorageService';
import { parseApiError } from '../../../utils/errorParser';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request Interceptor ─────────────────────────────────────────────────────
// Injects x-api-key from secure storage on every request automatically.
// Screens NEVER pass the API key manually.
apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const apiKey = await SecureStorageService.getApiKey();
  if (apiKey) {
    config.headers['x-api-key'] = apiKey;
  }
  return config;
});

// ─── Response Interceptor ────────────────────────────────────────────────────
// Maps all error shapes to a consistent ApiError.
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    return Promise.reject(parseApiError(error));
  }
);
```

---

### 5.3 Auth Service

#### `src/models/services/api/authService.ts`
```typescript
import axios from 'axios'; // NOT apiClient — auth endpoints don't need x-api-key
import { BASE_URL } from '../../../constants/api';
import { LoginResponse, OtpResponse, SignupResponse, User } from '../../types/auth.types';
import { parseApiError } from '../../../utils/errorParser';

const authAxios = axios.create({ baseURL: BASE_URL, timeout: 15_000 });

export const authService = {
  signup: async (email: string, password: string): Promise<SignupResponse> => {
    try {
      const { data } = await authAxios.post<SignupResponse>('/signup', { email, password });
      return data;
    } catch (e) { throw parseApiError(e); }
  },

  verifyOtp: async (email: string, otp_code: string): Promise<OtpResponse> => {
    try {
      const { data } = await authAxios.post<OtpResponse>('/verify-otp', { email, otp_code });
      return data;
    } catch (e) { throw parseApiError(e); }
  },

  login: async (email: string, password: string): Promise<LoginResponse> => {
    try {
      const { data } = await authAxios.post<LoginResponse>('/login', { email, password });
      return data;
    } catch (e) { throw parseApiError(e); }
  },

  // Requires Bearer JWT — NOT the api_key
  getProfile: async (token: string): Promise<User> => {
    try {
      const { data } = await authAxios.get<User>('/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data;
    } catch (e) { throw parseApiError(e); }
  },
};
```

---

### 5.4 Chat Service

#### `src/models/services/api/chatService.ts`
```typescript
import { apiClient } from './apiClient';
import { BASE_URL } from '../../../constants/api';
import { Conversation, Message, SSEDelta } from '../../types/chat.types';
import { SecureStorageService } from '../storage/SecureStorageService';

export const chatService = {
  getConversations: async (): Promise<Conversation[]> => {
    const { data } = await apiClient.get<Conversation[]>('/conversations');
    return data;
  },

  getConversation: async (id: string): Promise<Conversation> => {
    const { data } = await apiClient.get<Conversation>(`/conversations/${id}`);
    return data;
  },

  createConversation: async (
    title: string,
    mode: 'chat' | 'translate' = 'chat'
  ): Promise<Conversation> => {
    const { data } = await apiClient.post<Conversation>('/conversations', {
      title, mode, messages: [],
    });
    return data;
  },

  renameConversation: async (id: string, title: string): Promise<Conversation> => {
    const { data } = await apiClient.patch<Conversation>(`/conversations/${id}`, { title });
    return data;
  },

  deleteConversation: async (id: string): Promise<void> => {
    await apiClient.delete(`/conversations/${id}`);
  },

  addMessage: async (convId: string, role: string, content: string): Promise<Message> => {
    const { data } = await apiClient.post<Message>(`/conversations/${convId}/messages`, {
      role, content,
    });
    return data;
  },

  /**
   * Streams chat tokens via SSE (Server-Sent Events).
   * Returns a raw fetch Response — caller uses useSSEStream hook to read it.
   * We use fetch() here (not Axios) because Axios doesn't support streaming in RN.
   */
  streamChat: async (messages: { role: string; content: string }[]): Promise<Response> => {
    const apiKey = await SecureStorageService.getApiKey();
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey ?? '',
        'x-client-persist': '1', // We persist to DB ourselves via /conversations
      },
      body: JSON.stringify({
        messages,
        temperature: 0.7,
        max_tokens: 2048,
        stream: true,
      }),
    });
    if (!response.ok) throw new Error(`Chat HTTP ${response.status}`);
    return response;
  },
};
```

---

### 5.5 Voice Service

#### `src/models/services/api/voiceService.ts`
```typescript
import { apiClient } from './apiClient';
import { BASE_URL } from '../../../constants/api';
import { JobStatusResponse, SttJobResponse, TtsJobResponse, Voice } from '../../types/voice.types';
import { buildAudioUrl } from '../../../utils/buildAudioUrl';
import { SecureStorageService } from '../storage/SecureStorageService';

export const voiceService = {
  getVoices: async (): Promise<Voice[]> => {
    const { data } = await apiClient.get<{ voices: Voice[] }>('/voices');
    return data.voices;
  },

  /**
   * POST /text-to-speech
   * Returns the full absolute audio URL for playback.
   */
  textToSpeech: async (
    text: string,
    voice: string = 'divya',
    format: string = 'wav'
  ): Promise<TtsJobResponse & { fullAudioUrl: string }> => {
    const { data } = await apiClient.post<TtsJobResponse>('/text-to-speech', {
      text, voice, format,
    });
    return { ...data, fullAudioUrl: buildAudioUrl(data.audio_url) };
  },

  /**
   * POST /speech-to-text  (multipart/form-data)
   * file: a React Native file object or Blob
   */
  speechToText: async (
    fileUri: string,
    language?: string
  ): Promise<SttJobResponse> => {
    const apiKey = await SecureStorageService.getApiKey();
    const formData = new FormData();
    formData.append('file', {
      uri: fileUri,
      name: `audio_${Date.now()}.wav`,
      type: 'audio/wav',
    } as any);
    if (language && language !== 'auto') {
      formData.append('language', language);
    }
    const response = await fetch(`${BASE_URL}/speech-to-text`, {
      method: 'POST',
      headers: { 'x-api-key': apiKey ?? '' },
      body: formData,
    });
    if (!response.ok) throw new Error(`STT HTTP ${response.status}`);
    return response.json();
  },

  getJobStatus: async (jobId: string, jobType?: 'tts' | 'stt'): Promise<JobStatusResponse> => {
    const qs = jobType ? `?type=${jobType}` : '';
    const { data } = await apiClient.get<JobStatusResponse>(`/jobs/${jobId}${qs}`);
    return data;
  },
};
```

---

### 5.6 Storage Services

#### `src/models/services/storage/SecureStorageService.ts`
```typescript
import * as SecureStore from 'expo-secure-store';

const KEYS = {
  ACCESS_TOKEN: 'conversa_access_token',
  API_KEY: 'conversa_api_key',
} as const;

export const SecureStorageService = {
  setToken: (token: string) => SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, token),
  getToken: () => SecureStore.getItemAsync(KEYS.ACCESS_TOKEN),
  deleteToken: () => SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN),

  setApiKey: (key: string) => SecureStore.setItemAsync(KEYS.API_KEY, key),
  getApiKey: () => SecureStore.getItemAsync(KEYS.API_KEY),
  deleteApiKey: () => SecureStore.deleteItemAsync(KEYS.API_KEY),

  clearAll: async () => {
    await SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN);
    await SecureStore.deleteItemAsync(KEYS.API_KEY);
  },
};
```

#### `src/models/services/storage/PrefsStorageService.ts`
```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  THEME: 'conversa_theme',
  LANGUAGE: 'conversa_language',
  TRANSLATE_ENGINE: 'conversa_translate_engine',
} as const;

export const PrefsStorageService = {
  getTheme: () => AsyncStorage.getItem(KEYS.THEME),
  setTheme: (theme: 'dark' | 'light') => AsyncStorage.setItem(KEYS.THEME, theme),

  getLanguage: () => AsyncStorage.getItem(KEYS.LANGUAGE),
  setLanguage: (lang: string) => AsyncStorage.setItem(KEYS.LANGUAGE, lang),

  getTranslateEngine: () => AsyncStorage.getItem(KEYS.TRANSLATE_ENGINE),
  setTranslateEngine: (engine: string) => AsyncStorage.setItem(KEYS.TRANSLATE_ENGINE, engine),
};
```

---

## 6. Layer 2 — ViewModel (Zustand Stores)

> **Rule:** Stores are the ONLY place that calls services. Screens call store actions, not services.

### 6.1 Auth Store

#### `src/viewmodels/useAuthStore.ts`
```typescript
import { create } from 'zustand';
import { User } from '../models/types/auth.types';
import { authService } from '../models/services/api/authService';
import { SecureStorageService } from '../models/services/storage/SecureStorageService';
import { ApiError } from '../models/types/api.types';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;

  // actions
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  verifyOtp: (email: string, otp: string) => Promise<boolean>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<boolean>;  // called on app start
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.login(email, password);
      await SecureStorageService.setToken(result.access_token);
      await SecureStorageService.setApiKey(result.api_key);
      // Fetch full profile
      const user = await authService.getProfile(result.access_token);
      set({ user, token: result.access_token, isLoading: false });
    } catch (e) {
      set({ error: (e as ApiError).message, isLoading: false });
      throw e;
    }
  },

  signup: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      await authService.signup(email, password);
      set({ isLoading: false });
    } catch (e) {
      set({ error: (e as ApiError).message, isLoading: false });
      throw e;
    }
  },

  verifyOtp: async (email, otp) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.verifyOtp(email, otp);
      set({ isLoading: false });
      return result.verified;
    } catch (e) {
      set({ error: (e as ApiError).message, isLoading: false });
      throw e;
    }
  },

  logout: async () => {
    await SecureStorageService.clearAll();
    set({ user: null, token: null });
    // Each other store must be reset here (see each store's reset action)
  },

  restoreSession: async () => {
    const token = await SecureStorageService.getToken();
    if (!token) return false;
    try {
      const user = await authService.getProfile(token);
      set({ user, token });
      return true;
    } catch {
      await SecureStorageService.clearAll();
      return false;
    }
  },

  clearError: () => set({ error: null }),
}));
```

---

### 6.2 Chat Store

#### `src/viewmodels/useChatStore.ts`
```typescript
import { create } from 'zustand';
import { Conversation, Message } from '../models/types/chat.types';
import { chatService } from '../models/services/api/chatService';

interface ChatState {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Message[];
  streamingContent: string;       // accumulates SSE tokens
  isStreaming: boolean;
  isLoading: boolean;
  error: string | null;

  loadConversations: () => Promise<void>;
  openConversation: (id: string) => Promise<void>;
  createConversation: (title: string) => Promise<Conversation>;
  sendMessage: (text: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  renameConversation: (id: string, title: string) => Promise<void>;
  appendStreamToken: (token: string) => void;
  finalizeStream: (fullContent: string) => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversation: null,
  messages: [],
  streamingContent: '',
  isStreaming: false,
  isLoading: false,
  error: null,

  loadConversations: async () => {
    set({ isLoading: true });
    try {
      const conversations = await chatService.getConversations();
      set({ conversations, isLoading: false });
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
    }
  },

  openConversation: async (id) => {
    set({ isLoading: true });
    try {
      const conv = await chatService.getConversation(id);
      set({
        activeConversation: conv,
        messages: conv.messages ?? [],
        isLoading: false,
      });
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
    }
  },

  createConversation: async (title) => {
    const conv = await chatService.createConversation(title);
    set((s) => ({ conversations: [conv, ...s.conversations] }));
    return conv;
  },

  sendMessage: async (text) => {
    const { activeConversation, messages } = get();
    if (!activeConversation) return;

    // Optimistically add user message to UI
    const tempUserMsg: Message = {
      message_id: `temp_${Date.now()}`,
      conversation_id: activeConversation.conversation_id,
      user_id: '',
      role: 'user',
      content: text,
      source_lang: null,
      target_lang: null,
      engine: null,
      created_at: new Date().toISOString(),
    };
    set({ messages: [...messages, tempUserMsg], streamingContent: '', isStreaming: true });

    // Persist user message to backend
    await chatService.addMessage(activeConversation.conversation_id, 'user', text);

    // Get SSE response — actual reading is done by useSSEStream hook
    // which calls appendStreamToken / finalizeStream as it reads
    const history = [...messages, tempUserMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const response = await chatService.streamChat(history);
    return response as any; // returned to hook for reading
  },

  appendStreamToken: (token) => {
    set((s) => ({ streamingContent: s.streamingContent + token }));
  },

  finalizeStream: (fullContent) => {
    const { activeConversation, messages, streamingContent } = get();
    const assistantMsg: Message = {
      message_id: `final_${Date.now()}`,
      conversation_id: activeConversation?.conversation_id ?? '',
      user_id: '',
      role: 'assistant',
      content: fullContent || streamingContent,
      source_lang: null,
      target_lang: null,
      engine: null,
      created_at: new Date().toISOString(),
    };
    set({ messages: [...messages, assistantMsg], streamingContent: '', isStreaming: false });
    // Persist assistant message
    if (activeConversation) {
      chatService.addMessage(activeConversation.conversation_id, 'assistant', assistantMsg.content);
    }
  },

  deleteConversation: async (id) => {
    await chatService.deleteConversation(id);
    set((s) => ({ conversations: s.conversations.filter((c) => c.conversation_id !== id) }));
  },

  renameConversation: async (id, title) => {
    const updated = await chatService.renameConversation(id, title);
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.conversation_id === id ? updated : c
      ),
    }));
  },

  reset: () => set({ conversations: [], activeConversation: null, messages: [], streamingContent: '', isStreaming: false }),
}));
```

---

### 6.3 Translate Store

#### `src/viewmodels/useTranslateStore.ts`
```typescript
import { create } from 'zustand';
import { WsConnectionStatus, WsTranslateEngine, WsTranslateIncoming } from '../models/types/translate.types';
import { TranslateSocket } from '../models/services/websocket/TranslateSocket';

interface TranslateState {
  connectionStatus: WsConnectionStatus;
  sourceText: string;
  translatedText: string;
  streamingText: string;        // accumulates delta tokens
  sourceLang: string;
  targetLang: string;
  engine: WsTranslateEngine;
  msgId: number;                // monotonic counter (cancel stale)
  error: string | null;

  connect: (apiKey: string) => void;
  disconnect: () => void;
  translate: (text: string) => void;
  setEngine: (engine: WsTranslateEngine) => void;
  setTargetLang: (lang: string) => void;
  setSourceText: (text: string) => void;
}

export const useTranslateStore = create<TranslateState>((set, get) => ({
  connectionStatus: 'disconnected',
  sourceText: '',
  translatedText: '',
  streamingText: '',
  sourceLang: 'auto',
  targetLang: 'hi',
  engine: 'llm',
  msgId: 0,
  error: null,

  connect: (apiKey) => {
    TranslateSocket.connect(apiKey, {
      onOpen: () => set({ connectionStatus: 'connected', error: null }),
      onClose: () => set({ connectionStatus: 'reconnecting' }),
      onReconnecting: () => set({ connectionStatus: 'reconnecting' }),
      onMessage: (frame: WsTranslateIncoming) => {
        const { msgId } = get();
        if (frame.id !== undefined && frame.id !== msgId) return; // discard stale
        if (frame.type === 'delta') {
          set((s) => ({ streamingText: s.streamingText + (frame.content ?? '') }));
        } else if (frame.type === 'done') {
          set({ translatedText: frame.translation ?? get().streamingText, streamingText: '' });
        } else if (frame.type === 'error') {
          set({ error: frame.message ?? 'Translation error' });
        }
      },
      onError: (err) => set({ error: err, connectionStatus: 'disconnected' }),
    });
    set({ connectionStatus: 'connecting' });
  },

  disconnect: () => {
    TranslateSocket.disconnect();
    set({ connectionStatus: 'disconnected' });
  },

  translate: (text) => {
    const { targetLang, engine, msgId } = get();
    const nextId = msgId + 1;
    set({ msgId: nextId, streamingText: '', translatedText: '', sourceText: text });
    TranslateSocket.send({ type: 'translate', id: nextId, text, target_lang: targetLang, engine });
  },

  setEngine: (engine) => set({ engine }),
  setTargetLang: (lang) => set({ targetLang: lang }),
  setSourceText: (text) => set({ sourceText: text }),
}));
```

---

### 6.4 Voice Store

#### `src/viewmodels/useVoiceStore.ts`
```typescript
import { create } from 'zustand';
import { Voice, TtsJobResponse, SttJobResponse } from '../models/types/voice.types';
import { voiceService } from '../models/services/api/voiceService';

interface VoiceState {
  voices: Voice[];
  selectedVoice: string;
  ttsResult: (TtsJobResponse & { fullAudioUrl: string }) | null;
  sttTranscript: string | null;
  isLoadingVoices: boolean;
  isTtsLoading: boolean;
  isSttLoading: boolean;
  isRecording: boolean;
  error: string | null;

  loadVoices: () => Promise<void>;
  runTts: (text: string) => Promise<void>;
  runStt: (fileUri: string, language?: string) => Promise<void>;
  setSelectedVoice: (voiceId: string) => void;
  setIsRecording: (val: boolean) => void;
  clearResults: () => void;
}

export const useVoiceStore = create<VoiceState>((set) => ({
  voices: [],
  selectedVoice: 'divya',
  ttsResult: null,
  sttTranscript: null,
  isLoadingVoices: false,
  isTtsLoading: false,
  isSttLoading: false,
  isRecording: false,
  error: null,

  loadVoices: async () => {
    set({ isLoadingVoices: true });
    try {
      const voices = await voiceService.getVoices();
      set({ voices, isLoadingVoices: false });
    } catch (e: any) {
      set({ error: e.message, isLoadingVoices: false });
    }
  },

  runTts: async (text) => {
    set({ isTtsLoading: true, error: null, ttsResult: null });
    try {
      const { selectedVoice } = useVoiceStore.getState();
      const result = await voiceService.textToSpeech(text, selectedVoice);
      set({ ttsResult: result, isTtsLoading: false });
    } catch (e: any) {
      set({ error: e.message, isTtsLoading: false });
    }
  },

  runStt: async (fileUri, language) => {
    set({ isSttLoading: true, error: null, sttTranscript: null });
    try {
      const result = await voiceService.speechToText(fileUri, language);
      set({ sttTranscript: result.detail, isSttLoading: false }); // detail = transcript
    } catch (e: any) {
      set({ error: e.message, isSttLoading: false });
    }
  },

  setSelectedVoice: (voiceId) => set({ selectedVoice: voiceId }),
  setIsRecording: (val) => set({ isRecording: val }),
  clearResults: () => set({ ttsResult: null, sttTranscript: null }),
}));
```

---

## 7. Layer 3 — View (Screens + Components)

> **Rule:** Screens only call Zustand store actions and read Zustand state. Zero service imports.

### 7.1 Screen Pattern Template

```typescript
// app/(app)/chat/index.tsx
import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useChatStore } from '../../../src/viewmodels/useChatStore';
import { SafeContainer } from '../../../src/components/layout/SafeContainer';
import { ConversationCard } from '../../../src/components/chat/ConversationCard';
import { FlashList } from '@shopify/flash-list';
import { COLORS } from '../../../src/constants/theme';

export default function ChatListScreen() {
  // ─── Only reads from ViewModel ────────────────────────────────────────────
  const conversations = useChatStore((s) => s.conversations);
  const isLoading = useChatStore((s) => s.isLoading);
  const loadConversations = useChatStore((s) => s.loadConversations);
  const createConversation = useChatStore((s) => s.createConversation);

  useEffect(() => {
    loadConversations(); // Action in ViewModel → calls service
  }, []);

  return (
    <SafeContainer>
      <FlashList
        data={conversations}
        renderItem={({ item }) => <ConversationCard conversation={item} />}
        estimatedItemSize={80}
      />
    </SafeContainer>
  );
}
```

---

### 7.2 Streaming Chat Screen

```typescript
// app/(app)/chat/[id].tsx — key SSE streaming pattern
import { useSSEStream } from '../../../src/hooks/useSSEStream';
import { useChatStore } from '../../../src/viewmodels/useChatStore';

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const messages = useChatStore((s) => s.messages);
  const streamingContent = useChatStore((s) => s.streamingContent);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const appendStreamToken = useChatStore((s) => s.appendStreamToken);
  const finalizeStream = useChatStore((s) => s.finalizeStream);
  const openConversation = useChatStore((s) => s.openConversation);

  const { startStreaming } = useSSEStream({ onDelta: appendStreamToken, onDone: finalizeStream });

  useEffect(() => { openConversation(id); }, [id]);

  const handleSend = async (text: string) => {
    const response = await sendMessage(text) as Response;
    startStreaming(response); // hook reads the SSE response body
  };

  return (
    <SafeContainer>
      <FlashList
        data={messages}
        renderItem={({ item }) => <MessageBubble message={item} />}
        ListFooterComponent={
          isStreaming ? <StreamingBubble content={streamingContent} /> : null
        }
        estimatedItemSize={100}
      />
      <ChatInput onSend={handleSend} disabled={isStreaming} />
    </SafeContainer>
  );
}
```

---

## 8. Navigation & Auth Guard

### Root Layout with Auth Gate

#### `app/_layout.tsx`
```typescript
import { useEffect, useState } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../src/viewmodels/useAuthStore';

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const user = useAuthStore((s) => s.user);
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    restoreSession().finally(() => setIsReady(true));
  }, []);

  useEffect(() => {
    if (!isReady) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');   // Not logged in → login
    } else if (user && inAuthGroup) {
      router.replace('/(app)/dashboard'); // Logged in → app
    }
  }, [user, isReady, segments]);

  if (!isReady) return <SplashScreen />;
  return <Slot />;
}
```

### Navigation Flow
```
App Launch
  └── restoreSession()
        ├── token found + profile OK  →  /(app)/dashboard
        └── no token / expired        →  /(auth)/login

/(auth)/login    →  signup button  →  /(auth)/signup
/(auth)/signup   →  OTP sent       →  /(auth)/verify-otp
/(auth)/verify-otp → verified      →  /(auth)/login

/(app)/dashboard      ← tab
/(app)/chat/index     ← tab → tap row → /(app)/chat/[id]
/(app)/translate      ← tab
/(app)/voice          ← tab
/(app)/history        ← tab
/(app)/profile        ← tab
```

---

## 9. WebSocket Architecture

### 9.1 Base WebSocket Service

#### `src/models/services/websocket/WebSocketService.ts`
```typescript
import { WS_BASE_URL } from '../../../constants/api';
import { WS_CONFIG } from '../../../constants/config';

export interface WebSocketCallbacks {
  onOpen?: () => void;
  onClose?: () => void;
  onMessage?: (data: any) => void;
  onError?: (error: string) => void;
  onReconnecting?: () => void;
}

export class WebSocketService {
  protected ws: WebSocket | null = null;
  protected url: string = '';
  protected callbacks: WebSocketCallbacks = {};
  private retryCount = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private isManualDisconnect = false;

  connect(url: string, callbacks: WebSocketCallbacks): void {
    this.url = url;
    this.callbacks = callbacks;
    this.isManualDisconnect = false;
    this._connect();
  }

  private _connect(): void {
    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      this.retryCount = 0;
      this.callbacks.onOpen?.();
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data as string);
        this.callbacks.onMessage?.(data);
      } catch {
        // not JSON — ignore or handle raw
      }
    };

    this.ws.onerror = () => {
      this.callbacks.onError?.('WebSocket error');
    };

    this.ws.onclose = () => {
      if (this.isManualDisconnect) return;
      this.callbacks.onClose?.();
      this._scheduleReconnect();
    };
  }

  private _scheduleReconnect(): void {
    if (this.retryCount >= WS_CONFIG.MAX_RETRIES) {
      this.callbacks.onError?.('Max reconnect attempts reached');
      return;
    }
    const delay = Math.min(
      WS_CONFIG.BASE_DELAY_MS * Math.pow(2, this.retryCount),
      WS_CONFIG.MAX_DELAY_MS
    );
    this.retryCount++;
    this.callbacks.onReconnecting?.();
    this.retryTimer = setTimeout(() => this._connect(), delay);
  }

  send(data: object): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect(): void {
    this.isManualDisconnect = true;
    this.retryCount = 0;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.ws?.close();
    this.ws = null;
  }
}
```

### 9.2 Translate Socket

#### `src/models/services/websocket/TranslateSocket.ts`
```typescript
import { WebSocketService, WebSocketCallbacks } from './WebSocketService';
import { WS_BASE_URL } from '../../../constants/api';
import { WsTranslateIncoming, WsTranslateOutgoing } from '../../types/translate.types';

// Singleton — one instance for the whole app lifetime
class _TranslateSocket extends WebSocketService {
  connect(apiKey: string, callbacks: WebSocketCallbacks): void {
    const url = `${WS_BASE_URL}/ws/translate?api_key=${encodeURIComponent(apiKey)}`;
    super.connect(url, callbacks);
  }

  send(data: WsTranslateOutgoing): void {
    super.send(data);
  }

  ping(): void {
    super.send({ type: 'ping' });
  }
}

export const TranslateSocket = new _TranslateSocket();
```

### 9.3 Config

#### `src/constants/config.ts`
```typescript
export const WS_CONFIG = {
  MAX_RETRIES: 8,
  BASE_DELAY_MS: 1_000,    // 1s → 2s → 4s → 8s … cap at 30s
  MAX_DELAY_MS: 30_000,
} as const;

export const API_TIMEOUTS = {
  DEFAULT: 30_000,
  AUTH: 15_000,
  STREAM: 0,               // SSE — no timeout
  STT_UPLOAD: 60_000,
} as const;
```

### 9.4 Reconnect Backoff Sequence

```
Attempt 1  →  1s  delay
Attempt 2  →  2s  delay
Attempt 3  →  4s  delay
Attempt 4  →  8s  delay
Attempt 5  →  16s delay
Attempt 6  →  30s delay  (capped)
Attempt 7  →  30s delay
Attempt 8  →  30s delay
Attempt 9  →  STOP → onError("Max reconnect attempts reached")
```

WS Status shown in `WsStatusBar` component:
- 🟢 `connected` — Green pill "Live"
- 🟡 `reconnecting` — Yellow pill "Reconnecting…"
- 🔴 `disconnected` — Red pill "Offline" with manual "Reconnect" button

---

## 10. SSE Streaming (Chat)

#### `src/hooks/useSSEStream.ts`
```typescript
import { useCallback, useRef } from 'react';

interface SSEOptions {
  onDelta: (token: string) => void;
  onDone: (fullContent: string) => void;
  onError?: (err: string) => void;
}

/**
 * Reads an SSE (text/event-stream) fetch Response body.
 * Call startStreaming(response) after fetch('/api/chat').
 *
 * Server sends lines like:
 *   data: {"type":"delta","content":"Hello"}
 *   data: {"type":"done"}
 *   data: [DONE]
 */
export function useSSEStream({ onDelta, onDone, onError }: SSEOptions) {
  const accumulatedRef = useRef('');

  const startStreaming = useCallback(async (response: Response) => {
    accumulatedRef.current = '';
    const reader = response.body?.getReader();
    if (!reader) { onError?.('No response body'); return; }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Process complete lines
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? ''; // keep incomplete last line in buffer

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') {
            onDone(accumulatedRef.current);
            return;
          }
          try {
            const frame = JSON.parse(payload);
            if (frame.type === 'delta' && frame.content) {
              accumulatedRef.current += frame.content;
              onDelta(frame.content);
            } else if (frame.type === 'done') {
              onDone(accumulatedRef.current);
              return;
            } else if (frame.type === 'error') {
              onError?.(frame.message ?? 'Stream error');
              return;
            }
          } catch { /* skip malformed */ }
        }
      }
    } catch (err) {
      onError?.(String(err));
    } finally {
      reader.releaseLock();
    }
  }, [onDelta, onDone, onError]);

  return { startStreaming };
}
```

---

## 11. Audio (TTS / STT)

#### `src/hooks/useAudioRecorder.ts`
```typescript
import { useState, useRef } from 'react';
import { Audio } from 'expo-av';

export function useAudioRecorder() {
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const stopRecording = async (): Promise<string | null> => {
    try {
      if (!recordingRef.current) return null;
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      setIsRecording(false);
      return uri ?? null;          // Returns local file URI for STT upload
    } catch (e: any) {
      setError(e.message);
      return null;
    }
  };

  return { isRecording, startRecording, stopRecording, error };
}
```

#### `src/components/voice/AudioPlayer.tsx`
```typescript
import { Audio } from 'expo-av';
import { useEffect, useRef } from 'react';

interface Props {
  audioUrl: string;  // absolute URL from buildAudioUrl()
  autoPlay?: boolean;
}

export function AudioPlayer({ audioUrl, autoPlay = false }: Props) {
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    (async () => {
      const { sound } = await Audio.Sound.createAsync({ uri: audioUrl });
      soundRef.current = sound;
      if (autoPlay) await sound.playAsync();
    })();
    return () => { soundRef.current?.unloadAsync(); };
  }, [audioUrl]);

  // ... play/pause controls
}
```

---

## 12. Error Handling Strategy

### Error Parser

#### `src/utils/errorParser.ts`
```typescript
import { AxiosError } from 'axios';
import { ApiError, FastApiValidationError } from '../models/types/api.types';

export function parseApiError(error: any): ApiError {
  if (error instanceof AxiosError) {
    const data = error.response?.data as FastApiValidationError;
    let message = `HTTP ${error.response?.status ?? 'unknown'}`;

    if (Array.isArray(data?.detail)) {
      message = data.detail.map((d) => d.msg).join(', ');
    } else if (typeof data?.detail === 'string') {
      message = data.detail;
    } else if (error.message) {
      message = error.message;
    }

    return { status: error.response?.status ?? 0, message };
  }
  return { status: 0, message: String(error?.message ?? error) };
}
```

### Error Handling Rules

| Error Type | Handling |
|---|---|
| **Auth 401** | Clear SecureStore → redirect to login |
| **Rate limit 429** | Show toast: "Rate limit reached, please wait" |
| **Network timeout** | Show retry button in UI |
| **WS max retries** | Show "Offline" status bar + manual reconnect |
| **SSE error frame** | Show inline error, allow retry |
| **STT upload failure** | Show error toast, allow re-record |

### Global Error Display

Every Zustand store has an `error: string | null` field.  
The `SafeContainer` wrapper checks `useAppStore.globalError` for critical errors and shows a `Toast` component.  
Per-screen errors use `ErrorBanner` or inline error text.

---

## 13. Environment Configuration

#### `.env` (local dev — never commit)
```
EXPO_PUBLIC_API_BASE_URL=https://aiservices.dexaitech.com
EXPO_PUBLIC_WS_BASE_URL=wss://aiservices.dexaitech.com
```

#### `.env.production`
```
EXPO_PUBLIC_API_BASE_URL=https://aiservices.dexaitech.com
EXPO_PUBLIC_WS_BASE_URL=wss://aiservices.dexaitech.com
```

#### `src/constants/api.ts`
```typescript
// EXPO_PUBLIC_ prefix makes env vars available in the Expo bundle (like VITE_)
export const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL!;
export const WS_BASE_URL = process.env.EXPO_PUBLIC_WS_BASE_URL!;

export const ENDPOINTS = {
  // Auth
  SIGNUP: '/signup',
  VERIFY_OTP: '/verify-otp',
  LOGIN: '/login',
  PROFILE: '/profile',
  // Chat
  CONVERSATIONS: '/conversations',
  CONVERSATION: (id: string) => `/conversations/${id}`,
  MESSAGES: (id: string) => `/conversations/${id}/messages`,
  CHAT: '/api/chat',
  // Voice
  VOICES: '/voices',
  TTS: '/text-to-speech',
  STT: '/speech-to-text',
  JOB: (id: string) => `/jobs/${id}`,
  // Translate
  TRANSLATE: '/api/translate',
  // Health
  HEALTH: '/health',
  ENGINE_HEALTH: '/api/engine-health',
  // WebSocket
  WS_TRANSLATE: '/ws/translate',
  WS_VOICE_TRANSLATE: '/ws/voice-translate',
} as const;
```

#### `tsconfig.json`
```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "baseUrl": ".",
    "paths": {
      "@models/*": ["src/models/*"],
      "@viewmodels/*": ["src/viewmodels/*"],
      "@components/*": ["src/components/*"],
      "@hooks/*": ["src/hooks/*"],
      "@constants/*": ["src/constants/*"],
      "@utils/*": ["src/utils/*"]
    }
  }
}
```

#### `app.json` (key sections)
```json
{
  "expo": {
    "name": "Conversa AI",
    "slug": "conversa-ai",
    "version": "1.0.0",
    "scheme": "conversa",
    "ios": {
      "bundleIdentifier": "com.dexaitech.conversa",
      "infoPlist": {
        "NSMicrophoneUsageDescription": "Conversa AI needs microphone access to transcribe your voice."
      }
    },
    "android": {
      "package": "com.dexaitech.conversa",
      "permissions": ["RECORD_AUDIO", "INTERNET"]
    },
    "plugins": [
      "expo-router",
      "expo-secure-store",
      "expo-av"
    ]
  }
}
```

---

## 14. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| **Files — Screens** | PascalCase | `ChatScreen.tsx`, `login.tsx` (Expo Router uses lowercase) |
| **Files — Components** | PascalCase | `MessageBubble.tsx` |
| **Files — Services** | camelCase | `chatService.ts` |
| **Files — Stores** | camelCase, `use` prefix | `useChatStore.ts` |
| **Files — Hooks** | camelCase, `use` prefix | `useSSEStream.ts` |
| **Files — Types** | camelCase, `.types.ts` suffix | `chat.types.ts` |
| **Interfaces** | PascalCase | `interface ChatState {}` |
| **Store actions** | camelCase verbs | `loadConversations`, `sendMessage` |
| **Constants** | SCREAMING_SNAKE | `BASE_URL`, `MAX_RETRIES` |
| **Zustand selectors** | `(s) => s.fieldName` pattern | `useChatStore((s) => s.messages)` |
| **Expo Router files** | lowercase with brackets | `[id].tsx`, `index.tsx` |

---

## 15. Coding Rules

1. **No service imports in screens.** Screens only import from `@viewmodels/*`.  
2. **No React imports in models.** `src/models/` is pure TypeScript — no React, no React Native.
3. **One store per feature.** `useChatStore` for chat, `useVoiceStore` for voice — no mega-store.
4. **Always use typed selectors.** `useChatStore((s) => s.messages)` not `useChatStore()`.
5. **Never pass API key as props.** Axios interceptor injects it automatically from SecureStore.
6. **Async errors always set store.error.** Never let errors bubble to screens silently.
7. **Always reset store.error on new action.** Set `error: null` at the top of every async action.
8. **FlashList for all lists.** Never use `FlatList` — use `@shopify/flash-list`.
9. **SSE via fetch only.** Never use Axios for streaming — Axios doesn't support it in RN.
10. **Multipart uploads via fetch only.** Axios FormData can be flaky on RN; use native fetch.

---

## 16. Git Branching

```
main           ← production-ready only
  └── develop  ← integration branch
        ├── feature/auth-screens
        ├── feature/chat-streaming
        ├── feature/translate-websocket
        ├── feature/voice-tts-stt
        ├── feature/history
        └── fix/ws-reconnect-bug
```

**PR Rule:** All PRs target `develop`. `develop` → `main` is release only.  
**Commit format:** `feat(chat): add SSE streaming` / `fix(ws): handle disconnect on background`

---

## 17. Backend API Cheatsheet

Full reference for every call the mobile app makes:

| Feature | Method | Endpoint | Auth Header | Notes |
|---|---|---|---|---|
| Sign up | `POST` | `/signup` | none | `{email, password}` |
| Verify OTP | `POST` | `/verify-otp` | none | `{email, otp_code}` |
| Login | `POST` | `/login` | none | Returns `access_token` + `api_key` |
| Get Profile | `GET` | `/profile` | `Authorization: Bearer <token>` | JWT, NOT api_key |
| Get Conversations | `GET` | `/conversations` | `x-api-key` | |
| Get Conversation | `GET` | `/conversations/{id}` | `x-api-key` | Includes messages |
| Create Conversation | `POST` | `/conversations` | `x-api-key` | `{title, mode, messages:[]}` |
| Rename Conversation | `PATCH` | `/conversations/{id}` | `x-api-key` | `{title}` |
| Delete Conversation | `DELETE` | `/conversations/{id}` | `x-api-key` | |
| Add Message | `POST` | `/conversations/{id}/messages` | `x-api-key` | `{role, content}` |
| Chat (SSE) | `POST` | `/api/chat` | `x-api-key` + `x-client-persist: 1` | SSE stream |
| Translate (REST) | `POST` | `/api/translate` | `x-api-key` | `{text, target_lang, engine}` |
| Translate (WS) | `WS` | `/ws/translate?api_key=<key>` | query param | JSON frames |
| Voice Translate WS | `WS` | `/ws/voice-translate?api_key=<key>` | query param | JSON frames |
| Get Voices | `GET` | `/voices` | `x-api-key` | |
| Text to Speech | `POST` | `/text-to-speech` | `x-api-key` | `{text, voice, format}` |
| Speech to Text | `POST` | `/speech-to-text` | `x-api-key` | multipart `{file, language?}` |
| Job Status | `GET` | `/jobs/{id}?type=tts\|stt` | `x-api-key` | |
| Health | `GET` | `/health` | none | |
| Engine Health | `GET` | `/api/engine-health` | `x-api-key` | |

> **Audio URL pattern:** TTS response returns `audio_url: "/audio/tts/23.wav"` (relative).  
> Always call `buildAudioUrl(audio_url)` → `https://aiservices.dexaitech.com/audio/tts/23.wav`

---

*Document version: 1.0 — Approved July 2026*  
*Backend: `https://aiservices.dexaitech.com` (Gateway :8001)*
