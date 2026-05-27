# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Common Development Commands

- **Install dependencies**: `npm install`
- **Patch native modules** (required after install): `npx patch-package`
- **iOS setup**: `cd ios && pod install`
- **Run the app**:
  - Android: `npm run android`
  - iOS: `npm run ios`
- **Start Metro bundler only**: `npm run start`
- **Lint**: `npm run lint`
- **Run all tests**: `npm test`
- **Run a single test file**: `npm test -- <path/to/test.file.ts>` (e.g., `npm test -- src/__tests__/VoiceCommandService.test.ts`)
- **Generate Jest HTML report**: `npm run test:report`
- **Build Android release (CI)**: see `.github/workflows/android-release.yml`

## High‑Level Architecture

- **React Native (TypeScript)** is the primary UI framework.
- **Vision pipeline** runs in a native C++ worklet thread via `react-native-worklets-core`. Frames from `react-native-vision-camera` are processed by a TensorFlow Lite model (`yolov8n_float16.tflite`) using `react-native-fast-tflite` with a GPU delegate (Android) or CoreML (iOS). See `src/context/TensorflowContext.tsx` for the provider.
- **Spatial reasoning**: after object detection, a trapezoidal projection maps 2D detections to the ground plane, producing collision tiers (Near, Mid, Far). This drives the Text‑to‑Speech alerts.
- **Navigation**: `react-native-maplibre-gl` displays a guided map while OSRM provides routing. The navigation stack (`src/navigation/*`) stitches onboarding, auth, permissions, and the main tab navigator.
- **State management** is lightweight – React hooks and `useMemo`/`useEffect` are used throughout. No external state library.
- **Persistence**: SQLite via `react-native-quick-sqlite` stores trip history and user settings.
- **Audio**: `react-native-tts` for speech output; a priority queue ensures critical alerts pre‑empt ongoing messages.
- **Voice commands**: `react-native-voice` captures user speech; the service parses intents and triggers navigation or TTS actions.
- **Platform‑specific optimizations**:
  - Frame skipping targets ~5 FPS on mid‑range devices.
  - Map view is suspended when the camera view is active to free GPU resources.
  - Native modules are patched post‑install to fix known iOS/Android issues.

## Key Project Entry Points

- `App.tsx` – bootstraps the root providers (Tensorflow, navigation, etc.).
- `src/navigation/AppNavigator.tsx` – defines the root stack and onboarding flow.
- `src/screens/*` – UI screens organized by feature (auth, onboarding, main, permissions).
- `src/context/TensorflowContext.tsx` – loads the YOLO model and exposes it via `useTensorflow`.
- `src/utils/*` – helper functions for TTS, routing, and vision processing.

## Notable Scripts & Configurations

- **Jest** is configured in `jest.config.js` with HTML reporting (`jest-html-reporters`).
- **ESLint** uses the React Native preset (`@react-native/eslint-config`).
- **Patch‑Package** ensures native module patches are applied after each `npm install`.
- **Android CI** workflow (`.github/workflows/android-release.yml`) builds a release‑signed APK.

## Development Tips

- After pulling changes, always run `npm install && npx patch-package` before launching.
- Use the Tensorflow provider (`<TensorflowProvider>`) at the app root to guarantee the model is loaded before any vision components mount.
- When debugging vision worklets, enable remote JS debugging and monitor the console logs emitted from `TensorflowContext`.
- For UI tests, prefer the existing e2e Jest tests under `__tests__/e2e` which exercise the full navigation flow.
