# Cleanup Recommendations

The repository was likely initialized using a default Expo Router template, which included several boilerplate files. Over the course of development, a strict MVVM architecture was established inside the `src/` directory.

As a result, several leftover template files and folders now exist outside of `src/` and are dead code.

## Obsolete Expo Template Files

| File/Folder | Why it can be removed | Risk Level |
|-------------|-----------------------|------------|
| `app/(tabs)/` | We use `app/(app)/` for the authenticated tab layout. The original `(tabs)` folder is a leftover from the default Expo template. | **Low** - Safe to delete. |
| `app/modal.tsx` | We use native `react-native` modals or dedicated screens. This is a generic template modal. | **Low** - Safe to delete. |
| `components/` | All application UI components are stored inside `src/components/`. This root-level folder contains unused Expo defaults (e.g., `hello-wave.tsx`, `parallax-scroll-view.tsx`). | **Low** - Safe to delete. |
| `hooks/` | All custom hooks (like `useThemeColors.ts`) are stored in `src/hooks/`. This root-level folder contains unused default hooks. | **Low** - Safe to delete. |
| `constants/theme.ts` | The actual active theme tokens are located in `src/constants/theme.ts`. This root-level file is superseded. | **Low** - Check for imports just in case, but intended to be deleted. |

## Miscellaneous Files

| File | Why it can be removed | Risk Level |
|------|-----------------------|------------|
| `test_ws.js` | Appears to be a temporary scratch script for testing WebSocket connections in Node.js. | **Zero** - Safe to delete. |
| `conversa_mobile_architecture.md` | Contains outdated or early-draft architecture documentation. The true architecture is now documented in `README.md` and `HANDOVER.md`. | **Zero** - Safe to delete. |
