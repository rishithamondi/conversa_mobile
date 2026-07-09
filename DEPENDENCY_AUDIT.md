# Dependency Audit Report

This report analyzes `package.json` to identify required, optional, unused, and missing dependencies.

## 1. Required Dependencies (Actively Used)

These dependencies are actively referenced in the core `src/` MVVM architecture.

| Package | Version | Purpose |
|---------|---------|---------|
| `expo` | `~54.0.34` | Core React Native framework engine. |
| `expo-router` | `~6.0.23` | File-based navigation. |
| `zustand` | `^5.0.14` | Global state management (ViewModels). |
| `axios` | `^1.18.1` | Networking, API interception, and HTTP requests. |
| `expo-secure-store` | `~15.0.8` | Encrypted JWT token and API Key storage. |
| `expo-av` | `~16.0.8` | Audio recording and TTS playback (`VoiceService`). |
| `expo-file-system` | `~19.0.23` | Read/write local audio buffers and multipart URIs. |
| `expo-clipboard` | `~8.0.8` | Copy-to-clipboard functionality (Chat/Translate bubbles). |
| `@react-native-async-storage/async-storage` | `2.2.0` | Non-sensitive data persistence (Theme, Chat History). |
| `@expo/vector-icons` | `^15.0.3` | Scalable vector icons (`Feather`, `Lucide`). |
| `react-native-safe-area-context` | `~5.6.0` | UI component safe insets. |
| `react-native-reanimated` | `~4.1.1` | Native-driven UI animations. |
| `react-native-gesture-handler` | `~2.28.0` | Touch handlers. |

## 2. Optional / Structural Dependencies

These are automatically bundled by Expo and React Native, or used occasionally but do not break core features if unused.

| Package | Purpose |
|---------|---------|
| `expo-document-picker` | Native file picker. (Required if document uploading is built later, currently unused by core Chat/Voice). |
| `expo-sharing` | Native share sheets. (Currently unused but often bundled). |
| `expo-image` | High-performance image component. (Used by some standard Expo layouts). |
| `expo-font` | Custom font loading. |
| `expo-haptics` | Device vibration APIs. |
| `expo-system-ui` | Root view background color management. |
| `expo-splash-screen` | Splash screen rendering during session restoration. |
| `expo-constants` | Accessing `app.json` runtime variables. |

## 3. Unused Dependencies (Candidates for Removal)

These dependencies appear unused based on the current architecture but are typical defaults in Expo templates. Removing them reduces bundle size but shouldn't be done unless absolutely necessary due to Expo's strict lock-in requirements.

| Package | Why it is unused |
|---------|------------------|
| `expo-web-browser` | Usually used for OAuth. We use native email/password + OTP signup. |
| `react-native-worklets` | Used for advanced threading/vision. Not utilized in our standard UI. |

*Risk Level:* **Low**. You can uninstall them with `npm uninstall expo-web-browser react-native-worklets` if you want to optimize bundle size.

## 4. Missing Dependencies

No missing dependencies detected for current functionality.

*Note on `react-native-sse`:* This package was explicitly uninstalled to enforce 100% architectural parity with the web frontend. We now use a custom native `XMLHttpRequest` polyfill for stream parsing. Do not reinstall it.
