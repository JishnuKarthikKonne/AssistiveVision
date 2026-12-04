# Assistive Vision Companion

**Assistive Vision Companion** (`com.assistivevision.companion`) is an offline-first, voice- and haptic-driven accessibility application built for blind, low-vision, and no-spectacles users across **Web** and **Native Android APK** (Capacitor 9).

It follows a **Calm Accessibility** design philosophy:
- **Silent Haptic Background Radar:** Continuous obstacle tracking communicates via spatial vibration and optional stereo audio sonar rather than constant spoken chatter.
- **Strict Two-Tier Voice Gate:** Spoken output is reserved exclusively for explicit **AI Assistant** answers and imminent **Pre-Collision Steering** warnings (with a 4-second cooldown and duplicate-direction suppression)—all button/UI system chatter stays silent.
- **WCAG AAA Zero-Overlap Dark UI:** Fixed `100dvh` responsive CSS grid with high-contrast surfaces (`#000000`, `#FFD60A`, `#FFFFFF`, `#FF3B30`, `#00E676`, `#00E5FF`), large touch targets, zero unintended viewport scroll, and `0px` button overlap across phone (`360x800`, `390x844`) and tablet (`1280x800`) screens.

---

## Core Features

### 1. Offline 3-Lane Obstacle Radar, Approach-Speed Hazard & Pre-Collision Steering
- Powered offline by MediaPipe **`efficientdet_lite0.tflite`** running on a shared, zero-allocation `320×240` offscreen canvas throttled to `140ms` (~7 FPS) with an inference mutex and automatic lifecycle pause (`visibilitychange`, `blur`, `focus`) to prevent mobile WebView stalls.
- Splits the camera frame into **Left (`L`)**, **Center (`C`)**, and **Right (`R`)** spatial lanes with real-time `0–1` clearance bars and localized bounding boxes (`CRITICAL`, `WARNING`, `FAR`).
- **Approach-Speed Hazard Detection:** Tracks a 500ms sliding bounding-box expansion window (`>= 1.45×` area growth) to trigger urgent haptic pulses on fast-approaching obstacles.
- **Automatic Pre-Collision Path Steering:** Only when a `CRITICAL` or `FAST_APPROACH` hazard enters the walking path does the voice gate announce localized steering guidance (e.g., *step left*, *step right*, or *stop*).

### 2. "Find Object" Directional Radar
- Voice-triggered target localization (e.g., `"find phone"`, `"where is my bag"`, `"locate bottle"`) highlights matching objects in bright cyan (`#00E5FF`) with a live crosshair reticle on the camera `<canvas>`.
- Announces **clock-face direction** (`10 o'clock`, `11 o'clock`, `12 o'clock`, `1 o'clock`, `2 o'clock`) and distance tier (`arm's reach`, `a few steps away`, `across the room`), plus a **haptic Geiger-counter double-tap** when the target centers in frame.

### 3. Multimodal Gemini Vision Suite
- **Smart Model Routing:** Routes high-accuracy reading tasks through `gemini-4-hydrogen` (with automatic fallback to `gemini-3.8-flash` and `gemini-3.5-flash-lite`) and low-latency spatial tasks through `gemini-3.5-flash-lite`.
- **Indian Currency & OCR (`READ THIS`):** Counts banknotes and states total value in natural spoken words (e.g., *"Five hundred rupee note"*) across all 6 languages; warns if a note is partially cropped.
- **Specialized Modes:** Medicine & Expiry Date verification, Color/Pattern & Outfit inspection, and Bill/Receipt itemized & total summarization (accessible via voice or quick-action chips).
- **Blur & Darkness Frame Guard:** Measures Laplacian sharpness and frame luminance prior to scanning and alerts if the image is too blurry or dark.
- **Gallery / WhatsApp Image Inspector & Visual Memory:** Inspect saved/WhatsApp photos from the device gallery (`INSPECT PHOTO FROM GALLERY`) and ask follow-up questions using **90-second conversational visual memory**.

### 4. One-Shot Hybrid Contact & Face Recognition
- **Offline 478-Point 3D Engine:** Uses Google MediaPipe **`face_landmarker.task`** (`minFaceDetectionConfidence: 0.45`, `minFacePresenceConfidence: 0.45`, up to 3 simultaneous faces) with automatic fallback to `blaze_face_short_range.tflite`.
- **Pose-Invariant 32-D Facial Geometry:** Normalizes 3D inter-ocular distance, eye/nose/mouth proportions, cheekbone ratios, and jaw contour angles so head tilt and camera distance remain accurate.
- **Multi-Angle On-Device `IndexedDB` (`AssistiveVisionDB`):** Enrolls **1 to 3 angle samples** (`Front`, `Left Angle`, `Right Angle`) from live camera or gallery photos, supports adding angles to existing contacts, and backs up/restores locally via JSON export/import.
- **Live Canvas Face HUD & Hybrid Match:** Draws emerald green (`#00E676`) boxes with `<Name> (<Relationship>) • <Match>%` for recognized contacts and dashed amber (`#FFD60A`) boxes labeled `"Face Detected"` for unmatched faces every `250ms`. On `"who is there"` / `"who is in front of me"`, speaks instant local `FaceLandmarker` matches (`>= 0.86` confidence) immediately and cross-verifies multi-angle photos via `identifyPersonWithGemini()` when online.

### 5. No-Spectacles / Sight Index Adaptive Mode
- Enter corrective diopter power from **`-10.00 D` to `+10.00 D`** (`0.25 D` steps, plus quick presets `-1.50 D`, `-3.50 D`, `-6.00 D`, `+2.50 D`) and switch directly from the top header via **`NO SPECS: ON/OFF`**.
- Automatically adapts UI font scale (`1.0×`–`1.3×`), letter spacing, SVG edge sharpening, high-contrast polarity (`Gold / Black`, `Yellow / Black`, `White / Black`), **`1.5×`–`3.0×` hardware/digital zoom** (with a quick `1× Wide` override pill), and Guided Touch audio confirmation for `|diopter| >= 2.5 D`.

### 6. Full 6-Language Localization & Native TTS
- Complete UI, radar labels, object names, Gemini prompts, and speech synthesis across **6 languages**:
  - **English (`en-US`)**, **Hindi (`hi-IN`)**, **Tamil (`ta-IN`)**, **Telugu (`te-IN`)**, **Kannada (`kn-IN`)**, and **Malayalam (`ml-IN`)**.
- Supports adjustable spoken playback speeds (**`0.85×` Slow**, **`1.0×` Normal**, **`1.3×` Fast**, **`1.6×` Rapid**) via Settings or voice.

### 7. Hardware & Native Emergency Safety Suite
- **Auto-Torch Low-Light Control:** Samples average frame luminance every `1.5s` from the shared `320×240` canvas and toggles the rear LED flash automatically during dark scans or radar sessions.
- **Wearable & Bluetooth Controls:** Binds `MediaSession` headset buttons and camera shutter keys (hands-free voice activation, `READ THIS`, `DESCRIBE`, `RADAR` toggle).
- **Native Android `EmergencyBridge` (`MainActivity.java`):** Requests `CAMERA`, `RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `CALL_PHONE`, and `SEND_SMS` upfront on launch, normalizes 10-digit numbers with `+91`, and executes emergency SOS in strict foreground order:
  1. Dispatches multipart live GPS SMS silently via **`SmsManager`** (bypassing SMS app locks).
  2. Immediately places a direct voice call via **`Intent.ACTION_CALL`** while still in foreground (or re-requests `CALL_PHONE` and falls back to `Intent.ACTION_DIAL` if denied).
  3. Supports optional non-interrupting WhatsApp emergency delivery (`openEmergencyWhatsapp` / `"whatsapp emergency"`).

---

## Tech Stack

| Layer | Technologies & Models |
| :--- | :--- |
| **Frontend UI** | React `19.3`, TypeScript `7.0`, Vite `8.4`, Tailwind CSS `4.3`, `lucide-react` |
| **Native Android Layer** | Capacitor `9.0` (`@capacitor/android`, `@capacitor/core`), `@capacitor/haptics` (`9.0`), `@capacitor-community/text-to-speech` (`8.0.2`), custom `EmergencyBridge` Java plugin |
| **Offline Edge AI** | `@mediapipe/tasks-vision` (`1.2.3`) — `efficientdet_lite0.tflite` (Obstacle Radar), `face_landmarker.task` (478 3D Landmarks), `blaze_face_short_range.tflite` (fallback) |
| **Cloud Multimodal AI** | Google GenAI SDK (`@google/genai` `3.7.0`) — `gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.5-flash-lite` |
| **On-Device Storage** | Native `IndexedDB` (`AssistiveVisionDB` / `contacts` store) for multi-angle portraits & 32-D geometry vectors + `localStorage` for user settings & scan history |
| **Audio & Haptics** | Native Android TTS + Web Speech API + Web Audio API 3D Stereo Panner + Capacitor Haptics |

---

## Architecture Overview

```text
src/
├── App.tsx                             # Main 100dvh grid layout, 140ms radar & 250ms face loop, voice intent router
├── config/appConfig.ts                 # Gemini model chains, radar/face thresholds, 6-language metadata, storage keys
├── components/
│   ├── CameraFeed.tsx                  # Live video, shared 320x240 inference canvas, object & face canvas overlays, torch
│   ├── SettingsModal.tsx               # Sight Profile, SOS automation/permissions, Find Object, Speed, Gallery & History
│   ├── ContactsModal.tsx               # 1–3 angle enrollment (Front / Left Angle / Right Angle), IndexedDB list, JSON backup
│   └── ApiKeyModal.tsx                 # Gemini API key configuration & live connectivity test
├── services/
│   ├── obstacleService.ts              # MediaPipe ObjectDetector 3-lane clearance, fast-approach & collision steering
│   ├── faceRecognitionService.ts       # MediaPipe FaceLandmarker 32-D geometry + BlazeFace fallback + cosine matching
│   ├── contactDbService.ts             # AssistiveVisionDB IndexedDB wrapper, multi-angle schema & legacy migration
│   ├── visionService.ts                # Gemini Precision/Fast routing, currency/medicine/receipt/outfit/GPS/face match
│   ├── speechService.ts                # Multilingual intent parser, AI-only + 4s collision gate, native/Web TTS & haptics
│   ├── emergencyService.ts             # GPS acquisition + Capacitor EmergencyBridge JS wrapper
│   ├── visionProfileService.ts         # Diopter-to-scale/zoom/sharpen calibration
│   ├── torchService.ts                 # LED flash track constraints + luminance sampling
│   ├── wearableControlService.ts       # MediaSession & Bluetooth shutter bindings
│   ├── scanHistoryService.ts           # Persistent recent scan log
│   └── soundService.ts                 # Spatial stereo sonar pulses & tactile audio cues
├── i18n/
│   ├── translations.ts                 # Core UI, radar, object labels & announcements in 6 languages
│   └── featureTranslations.ts          # Extended modes, Sight Profile, Find Object & SOS strings in 6 languages
android/
└── app/src/main/
    ├── AndroidManifest.xml             # Camera, Audio, GPS, Call, SMS, Vibrate, Bluetooth permissions & WhatsApp queries
    └── java/com/assistivevision/companion/MainActivity.java
                                        # EmergencyBridgePlugin (SmsManager + ACTION_CALL + openEmergencyWhatsapp)
```

---

## Installation & Setup

### Prerequisites
- **Node.js** `18+` and **npm**
- **Android Platform Tools (`adb`)** for USB/wireless APK installation
- **Android Studio / Android SDK (API 34+)** and **JDK 21** (only required if building the APK from source)
- A **Google Gemini API Key** ([Google AI Studio](https://aistudio.google.com/)) for cloud OCR, scene description, and multimodal Q&A (offline Obstacle Radar, Find Object, and local FaceLandmarker work offline without an API key)

---

### Option 1: Install Android APK via ADB (USB & Wireless)

A pre-built, signed debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk` (Android 7.0+ / API 24+).

1. **Enable Developer Options & USB Debugging on your Android device:**
   - Open **Settings → About phone** and tap **Build number** 7 times.
   - Open **Settings → System → Developer options** and enable **USB debugging** (or **Wireless debugging** on Android 11+).
2. **Verify ADB connection:**
   - **USB:** Connect via cable, accept the RSA prompt on your phone, and run:
     ```bash
     adb devices
     ```
   - **Wireless (Android 11+):** Pair using the IP/port shown under *Pair device with pairing code*:
     ```bash
     adb pair <DEVICE_IP>:<PAIR_PORT>
     adb connect <DEVICE_IP>:<CONNECT_PORT>
     adb devices
     ```
3. **Install (or update) the APK:**
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```
   *(If you previously installed an APK signed with a different keystore and see `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, run `adb uninstall com.assistivevision.companion` first, then re-run `adb install`.)*

---

### Option 2: Run Locally in Web Browser

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/JishnuKarthikKonne/AssistiveVision.git
   cd AssistiveVision
   npm install
   ```
2. **Optional environment key (`.env.local`):**
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   ```
   *(You can also enter and test your key directly inside the app via the `API KEY` button.)*
3. **Start the development server:**
   ```bash
   npm run dev
   ```
4. Open the printed `http://localhost:5173` URL in Chrome/Edge (camera & microphone APIs require `localhost` or `https://`).

---

### Option 3: Build Android APK from Source

1. **Build the production web bundle and sync assets to Capacitor:**
   ```bash
   npm run build
   npx cap sync android
   ```
2. **Compile the Android debug APK:**
   - **Windows (PowerShell):**
     ```powershell
     cd android
     .\gradlew.bat assembleDebug
     ```
   - **macOS / Linux:**
     ```bash
     cd android
     ./gradlew assembleDebug
     ```
3. Locate the APK at:
   ```text
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

---

### First-Launch Setup
1. **Grant Runtime Permissions:** On first launch on Android, allow **`CAMERA`**, **`RECORD_AUDIO`**, **`ACCESS_FINE_LOCATION`**, **`CALL_PHONE`**, and **`SEND_SMS`** so voice commands, live obstacle/face tracking, and background SOS dispatch work without prompts during emergencies.
2. **Configure Gemini API Key:** Tap **`API KEY`** in the top bar, paste your Gemini API key, and tap **Test & Save**.
3. *(Optional)* Open **`SETTINGS`** to configure your **Emergency Contact Phone**, toggle **Direct Auto-Call / Background Auto-SMS**, calibrate your **No-Spectacles Diopter Profile**, and enroll family/friend **Saved Contacts** (1–3 angles).

---

## Voice Commands Quick Reference

Tap the **`VOICE ASSISTANT`** bar (or press your Bluetooth headset/shutter button) and speak any command below. Unrecognized natural-language questions automatically trigger a contextual **Visual Q&A** query (with 90-second memory).

| Category | Example Voice Commands | Behavior |
| :--- | :--- | :--- |
| **Reading & Currency** | `"read"`, `"read this"`, `"scan text"`, `"count money"`, `"count currency"` | Reads text and counts currency notes in spoken words |
| **Scene & Follow-up Q&A** | `"describe"`, `"describe scene"`, `"what is in front of me"`, `"describe photo"` *(or ask any question)* | Spatial overview (left/center/right) or conversational Visual Q&A |
| **Specialized Modes** | `"check medicine"`, `"check expiry"`, `"what color"`, `"outfit check"`, `"read bill"`, `"read receipt"` | Medicine expiry verification, garment color/pattern check, or receipt total |
| **Find Object Radar** | `"find phone"`, `"where is my bag"`, `"locate bottle"`, `"where is it"`, `"stop finding"` | Cyan crosshair tracking, clock-face angle, and haptic Geiger lock-on |
| **Face Recognition** | `"who is there"`, `"who is in front of me"`, `"recognize faces"` | Instant 3D `FaceLandmarker` match + online Gemini verification |
| **Radar & Audio Controls** | `"radar on"` / `"radar off"`, `"sonar on"` / `"sonar off"`, `"torch on"` / `"torch off"` | Toggle obstacle radar, spatial stereo sonar, or LED flashlight |
| **Accessibility & Voice** | `"no spectacles mode on"` / `"off"`, `"speak faster"`, `"speak slower"`, `"normal speed"`, `"repeat"`, `"stop"` | Toggle sight profile, adjust TTS speed, replay last result, or silence audio |
| **Language & Camera** | `"switch to hindi"`, `"tamil"`, `"telugu"`, `"kannada"`, `"malayalam"`, `"english"`, `"switch camera"` | Switch all UI & speech across 6 languages or flip front/rear camera |
| **Location & Safety SOS** | `"where am i"`, `"my location"`, `"emergency"`, `"sos"`, `"call emergency"`, `"whatsapp emergency"` | GPS + camera surroundings guide, or foreground SOS SMS + Call / WhatsApp |

> Native-script voice triggers (such as `"पढ़ो"`, `"यह पढ़ो"`, `"படி"`, `"இதைப் படி"`, `"వివరించు"`, `"ಯಾರು ಅಲ್ಲಿ"`, `"ആരാണവിടെ"`, `"रडार चालू"`, `"रुको"`, `"दोहराओ"`) are also recognized across all 6 languages.
