# Handover Document

## Project Summary
Conversa AI Mobile is currently at **Phase 9+** of development. The primary objective of the last phase was to establish 100% backend functional parity with the `kdext_conversa_ai_ui` web application without introducing unnecessary mobile-specific dependencies (like `react-native-sse`). The app currently compiles without TypeScript errors, and all core features (Auth, Dashboard, Chat, Voice, Translate, History) are structurally complete and successfully communicate with the backend.

## What Has Been Completed
- **MVVM Architecture Migration:** Shifted from monolithic components to a strict separation of concerns using Zustand for ViewModels and pure classes for Services.
- **Expo Router Integration:** Implemented an authentication guard in `app/_layout.tsx` that routes users between `/(auth)` and `/(app)` based on their Zustand session state.
- **Strict Backend Parity:** Reversed several mobile-specific assumptions (e.g. replacing `react-native-sse` with a custom native `XMLHttpRequest` streamer) to ensure the mobile app uses the exact same API signatures, chunked streaming logic, and headers as the web app.
- **Secure Authentication:** Wired up Expo SecureStore to securely cache JWT access tokens and API keys.

## Current Working Features
- **Authentication:** Signup, Login, OTP Verification, Logout, and Session Restoration.
- **Chat:** Native streaming chat (manually processing XHR `onreadystatechange` chunks).
- **Translate:** WebSocket-based live translation with automatic 25s ping keepalives.
- **Voice:** `fastTts` and `fastStt` handling via `multipart/form-data` uploads.
- **Dashboard & History:** Pulling profile data and conversation lists directly from the Gateway API.

## Features Requiring Verification
- None pending core verification. All major integrations have been traced, verified against the backend Gateway, and fixed.
- **UI Polish Verification:** The UI matches the web app structurally, but design aesthetics, micro-animations, and edge-case rendering (like extremely long messages) have not been subjected to extensive QA.

## Known Bugs
- **Missing `Blob`/`FileReader` polyfills causing `expo-av` friction:**
  - *Root Cause:* React Native does not support browser standard `Blob` APIs.
  - *Involved Files:* `src/models/services/voiceService.ts`.
  - *Suggested Fix:* Current implementation works around this by passing file URIs directly to `FormData`. Do not attempt to use `fetch` or `Blob` for audio uploads without native file-system URIs.

## Important Files
- `app/_layout.tsx`: The gatekeeper. Handles splash screen hiding and protects authenticated routes based on `useAuthStore().isRestoring`.
- `src/models/services/chatService.ts`: Contains the custom `streamChat` function. This is critical as it completely replaces third-party SSE libraries by slicing native XHR responses exactly like the web's `getReader()`.
- `src/models/services/apiClient.ts`: Central Axios instance. Contains the request interceptor that injects the `Bearer` token and `x-api-key`.
- `src/viewmodels/useAuthStore.ts`: The central source of truth for user session state.
- `src/models/services/websocket/TranslateSocket.ts`: Native WebSocket implementation. It contains custom reconnect delays, keepalive intervals, and intentionally structured teardowns.

## Backend Overview
- **Base HTTP URL:** `EXPO_PUBLIC_API_BASE_URL` (e.g., `https://aiservices.dexaitech.com`)
- **WebSocket URL:** `EXPO_PUBLIC_WS_BASE_URL` (e.g., `wss://aiservices.dexaitech.com`)
- **Token Flow:** `POST /login` -> returns `access_token` and `api_key`. Mobile saves both in SecureStore.
- **Authentication Mechanism:** The Axios interceptor looks for `authType: 'bearer'` or `authType: 'api-key'` in the request config, grabs the respective credential from SecureStore, and attaches it (`Authorization: Bearer <token>` or `x-api-key: <key>`).

## Development Notes
- **React Native Limitations:** `fetch` buffering limits streaming. We used `XMLHttpRequest` to read chunks dynamically. Do not try to convert `chatService.ts` to `fetch` streaming; it will fail on mobile.
- **Architectural Tradeoffs:** We use Zustand globally for state management to avoid prop-drilling, but the UI components still manage their own *local* transient states (like input box text).
- **Backend Logging:** The backend FastAPI server (`app/main.py`) logs all HTTP exceptions to an SQLite database. If mobile requests fail, check the backend logs.

## Suggested Next Steps
1. **Remove Unused Assets & Templates:** Clean up default Expo template artifacts.
2. **UI/UX Polish:** Audit the screens for safe-area compliance on varying device notches. Implement dark mode correctly across all views using the `useThemeColors` hook.
3. **Upgrade Expo AV:** Prepare for the deprecation of `expo-av` by researching `expo-audio` migration paths.
4. **End-to-End Testing:** Write Detox/Jest tests for critical flows like Authentication and Chat Streaming.
