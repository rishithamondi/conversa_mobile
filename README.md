# Conversa AI Mobile

Conversa AI Mobile is the official React Native companion to the Conversa AI web application (`kdext_conversa_ai_ui`). It provides the exact same intelligent chat, live voice translation, and text-to-speech features via a native mobile experience.

This application is built for 100% backend functional parity with the web frontend, relying on the identical FastAPI Gateway (`kdext_conversa_ai_gateway_api`). It shares the same authentication flow, Gateway API keys, SSE streaming patterns, and WebSocket translation handshakes without simulating or faking any backend behavior.

## Current Implementation Status
**Status:** Feature Complete (Phase 9+).
All core functionalities including Authentication, Dashboard, Chat (with native XHR streaming), Voice (multipart TTS/STT), Translate (WebSockets), and Profile are fully connected to the backend. The application is ready for handover, UI polish, and production testing.

---

## Architecture

The project relies on a clean **Model-View-ViewModel (MVVM)** architecture paired with **Expo Router** for file-based navigation.

* **Views (app/)**: Expo Router screens that define the UI structure. They contain minimal logic and delegate state/actions to ViewModels.
* **ViewModels (src/viewmodels/)**: Zustand stores that orchestrate business logic, handle loading/error states, and bind data to the Views.
* **Models/Services (src/models/services/)**: Pure TypeScript classes/objects responsible for external networking (Axios API calls, WebSockets, SecureStore). They are agnostic to React components.
* **Components (src/components/)**: Reusable, stateless (or localized state) UI building blocks (e.g., `MessageBubble`, `LoadingSpinner`).

### Folder Tree

```text
conversa_mobile/
├── app/                  # Expo Router file-based navigation routes
│   ├── (auth)/           # Unauthenticated screens (Login, Signup, OTP)
│   ├── (app)/            # Authenticated tabs (Dashboard, Chat, Voice, Translate, Profile)
│   ├── _layout.tsx       # Root layout handling session hydration & protected routing
│   └── +not-found.tsx    # 404 screen
├── src/
│   ├── components/       # Domain-specific and generic UI components
│   │   ├── auth/
│   │   ├── chat/
│   │   ├── dashboard/
│   │   ├── layout/       # SafeContainer, Layout abstractions
│   │   ├── translate/
│   │   └── voice/
│   ├── constants/        # Theme tokens, typography, API URLs
│   ├── hooks/            # Custom React hooks (e.g., useThemeColors)
│   ├── models/           
│   │   ├── services/     # Axios client, SecureStorage, VoiceService, ChatService, WebSockets
│   │   └── types/        # TypeScript interfaces defining backend API contracts
│   ├── utils/            # Helper functions (e.g., error parsers, file formatters)
│   └── viewmodels/       # Zustand state management (useAuthStore, useChatStore, etc.)
├── assets/               # Local images and fonts
└── scripts/              # Project initialization/reset scripts
```

---

## Technology Stack

| Technology | Purpose |
|------------|---------|
| **Expo SDK 54** | The core React Native framework for rapid development and native compilation. |
| **React Native** | Cross-platform mobile rendering engine. |
| **TypeScript** | Strict type-safety across the entire codebase to match backend schemas. |
| **Expo Router** | File-based routing providing deep linking and a web-like navigation mental model. |
| **Zustand** | Lightweight, boilerplate-free global state management (replaces Redux/Context). |
| **Axios** | HTTP client handling request/response interceptors (bearer tokens, error formatting). |
| **Expo Secure Store** | Device-encrypted Keychain/Keystore storage for JWTs and API Keys. |
| **AsyncStorage** | Local persistent storage for non-sensitive data (Theme preferences, cached histories). |
| **Expo Clipboard** | Native copy-to-clipboard functionality (used in chat/translate). |
| **Expo Document Picker** | Access to native file systems for uploading audio/documents. |
| **Expo File System** | Read/write local files (used to buffer TTS audio and STT recordings). |
| **Expo AV** | Native audio recording and playback capabilities. |

---

## Installation

To set up the project locally:

```bash
# 1. Clone the repository
git clone <repository_url>
cd conversa_mobile

# 2. Install dependencies
npm install

# 3. Setup environment variables
cp .env.example .env
# Edit .env with your local backend IP (do NOT use localhost/127.0.0.1 for mobile, use your LAN IP)
```

**Required Expo Commands:**
If you ever wipe your `node_modules` or `package.json`, install Expo modules via `npx expo install`:
```bash
npx expo install expo-router react-native-safe-area-context react-native-screens expo-secure-store expo-av expo-file-system expo-document-picker @react-native-async-storage/async-storage
npm install axios zustand
```

---

## Environment Variables

Located in `.env`.

| Variable | Expected Value | Purpose | Where it is used |
|----------|----------------|---------|------------------|
| `EXPO_PUBLIC_API_BASE_URL` | `http://<LAN_IP>:8001` or `https://aiservices.dexaitech.com` | The base HTTP Gateway API URL. | `src/constants/api.ts`, Axios Client |
| `EXPO_PUBLIC_WS_BASE_URL` | `ws://<LAN_IP>:8001` or `wss://aiservices.dexaitech.com` | The base WebSocket Gateway URL. | `src/constants/api.ts`, TranslateSocket |

---

## Running the Project

```bash
# Start the Expo Metro Bundler
npm start

# Start and clear the Metro cache (use if you face weird compilation issues)
npm start -c

# Run directly on iOS simulator (requires macOS)
npm run ios

# Run directly on Android emulator
npm run android
```
**Expo Go:** Download the Expo Go app on your physical device, connect to the same Wi-Fi network as your computer, and scan the QR code generated by `npm start`.

---

## Backend Integration

The app mirrors `kdext_conversa_ai_ui` exactly.

* **Authentication:** `POST /login`, `POST /signup`, `POST /verify-otp`, `GET /profile`. Triggered by `authService.ts`. Uses `authType: 'none'` for login and `authType: 'bearer'` for profile.
* **Chat:** `GET /conversations`, `POST /conversations`. The streaming endpoint `POST /api/chat` uses a native React Native `XMLHttpRequest` to read chunked `text/event-stream` payloads without third-party dependencies.
* **Voice:** `POST /api/voice/tts` and `POST /api/voice/stt`. Due to React Native lacking a standard `File` or `Blob` API identical to the browser, requests are built using `FormData` with `uri`, `type`, and `name` object payloads sent to the Gateway.
* **Translate:** `wss://.../ws/translate?api_key=...`. Handled purely via native `WebSocket` in `TranslateSocket.ts` with a 25s ping-pong keepalive.
* **Dashboard:** Fetches profile data via `/profile` and computes mock local storage analytics to match the web.

---

## Authentication Flow

1. **Signup:** User provides email/password. Sent to `POST /signup`.
2. **Verify OTP:** User inputs OTP sent to email. Sent to `POST /verify-otp`.
3. **Login:** Sent to `POST /login`. Returns `access_token` and `api_key`.
4. **Hydration (Session Restore):** `SecureStorageService` saves tokens to the Keychain. The `_layout.tsx` checks `useAuthStore().restoreSession()` on boot. It reads the token, attaches it to the Axios interceptor, and fetches `GET /profile` to re-hydrate the `user` state. If valid, the user routes to `/(app)/`.
5. **Logout:** Tokens are purged from SecureStore, and Zustand resets the `user` to null, triggering the layout router to kick the user back to `/(auth)/login`.

---

## State Management

Zustand stores dictate UI behavior globally:

* **`useAuthStore`:** Manages the `user` object, login/signup loading states, errors, and session restoration.
* **`useChatStore`:** Manages conversation lists, active conversation contexts, and the complex SSE-like chunk streaming logic (`abortStream`, `streamingContent`).
* **`useTranslateStore`:** Manages WebSocket socket state (`TranslateSocket`), connection retries, language selections, and translation history queues.
* **`useVoiceStore`:** Manages audio recording states, generated text outputs, TTS audio buffering, and loading flags.
* **`useHistoryStore`:** Caches the `Conversation` list for the History tab.

---

## Features

| Feature | Status | Backend Connected | Notes |
|---------|--------|-------------------|-------|
| Authentication | ✅ Complete | Yes | Signup, Login, OTP, Session Restore, Logout |
| Dashboard | ✅ Complete | Yes | Fetches Profile. Mimics web local storage stats. |
| Profile | ✅ Complete | Yes | Profile view, Theme toggling. |
| Chat | ✅ Complete | Yes | True native XHR Streaming. |
| Voice | ✅ Complete | Yes | Fast TTS & STT endpoints via multipart. |
| Translate | ✅ Complete | Yes | Live WebSockets with keepalive & ID-based ordering. |
| History | ✅ Complete | Yes | Conversation loading & display. |
| Settings | ✅ Complete | No | Local Async Storage (Theme toggle). |

---

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `expo` | `~54.0.34` | Core React Native framework |
| `expo-router` | `~6.0.23` | File-based navigation |
| `zustand` | `^5.0.14` | Global state management |
| `axios` | `^1.18.1` | HTTP API Client |
| `expo-secure-store` | `~15.0.8` | Encrypted JWT & API Key storage |
| `expo-av` | `~16.0.8` | Audio recording and TTS playback |
| `expo-file-system` | `~19.0.23` | Local file management for audio blobs |
| `@react-native-async-storage/async-storage` | `2.2.0` | Non-sensitive local persistence |
| `@expo/vector-icons` | `^15.0.3` | Scalable vector icons |

---

## Known Issues

* **Expo AV Deprecation Warnings:** Expo AV is nearing deprecation in favor of `expo-audio`. The app currently uses Expo AV. Upgrading to `expo-audio` is recommended in future iterations.
* **Network Trace Logs:** The custom XHR streaming implementation bypasses standard Axios interceptors, so `streamChat` requests won't appear in the Axios interceptor console logs.
* **Blob/FileReader Limitations:** React Native lacks browser-standard `Blob` handling. Voice STT uses `uri` FormData objects instead of raw binary buffers. This is working but different from the web approach.

---

## Troubleshooting

* **"Invalid token" on Session Restore:** 
  If you altered the backend DB or restarted the backend with a different JWT secret, the locally secured token becomes invalid. Simply wipe app data or log out to clear SecureStore and login again.
* **WebSocket connection error:**
  Usually indicates the Gateway server is unreachable, OR the `api_key` query parameter was rejected by the Gateway. Verify your login session has a valid API key.
* **Network Request Failed (Chat Streaming):**
  Check if your `.env` points to `localhost` instead of your machine's LAN IP. Android Emulators require `10.0.2.2`, physical devices require `192.168.x.x`.
* **Metro Cache Issues:**
  Run `npm start -c` to clear the bundler cache if you rename files or experience phantom TypeScript errors.

---

## Development Workflow

1. **Run Locally:** `npm start`
2. **Architecture Enforcement:** 
   - Keep views (`app/`) stateless.
   - Keep business logic in `viewmodels/`.
   - Keep network requests in `models/services/`.
3. **Adding Dependencies:** Use `npx expo install <pkg>` instead of `npm install` to ensure React Native version compatibility.

## Future Improvements

* [ ] Add UI Polish (micro-animations, tailored dark mode palettes).
* [ ] Migrate `expo-av` to `expo-audio`.
* [ ] Add automated React Native tests (Jest/Detox).
* [ ] Wire up push notifications if backend implements them.
