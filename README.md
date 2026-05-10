# Eye for Blind 👁️🚶
### AI-Powered Assistive Navigation for the Visually Impaired

Eye for Blind is a Professional React Native application designed to empower blind and visually impaired individuals with real-time spatial awareness and navigation capabilities. Using on-device machine learning (YOLOv8) and perspective-aware spatial algorithms, the app transforms a smartphone camera into a reliable virtual assistant.

---

## 🗺️ System Architecture & Workflow

The application operates on a multi-threaded architecture that separates the high-frequency AI vision loop from the lower-frequency navigation and UI logic.

```mermaid
flowchart TD
    %% Application Lifecycle
    Start([App Launch]) --> Dash[Home Dashboard]
    Dash --> Map[Guided Map Screen]
    Map -->|OSRM Route| Nav[Navigation Assistant]
    Dash --> Nav

    %% AI Pipeline
    subgraph AI ["AI Vision Pipeline (GPU)"]
        direction TB
        Camera[Vision Camera Feed] --> Worklet[Frame Processor Worklet]
        Worklet --> Inference[YOLOv8n GPU Inference]
        Inference --> NMS[NMS & Filter]
    end
    Nav ===> Camera

    %% Decision Engine
    subgraph Engine ["Spatial Reasoning Engine"]
        direction TB
        NMS --> Trap[Trapezoidal Projection]
        Trap --> Tier{Collision Tier?}
        
        Tier -->|Near| Stop[Critical Action]:::critical
        Tier -->|Mid| Warn[Cautionary Alert]:::caution
        Tier -->|Far| Track[Silent Tracking]
    end

    %% Feedback Loop
    subgraph Feedback ["Feedback & Guidance"]
        direction TB
        Stop --> TTS
        Warn --> TTS
        Path[Path Guidance] --> TTS([Text-to-Speech])
    end
    
    %% Path logic
    Nav -- "GPS + Motion" --> Path

    %% Styles
    classDef critical fill:#ff4d4d,stroke:#b91c1c,color:#fff
    classDef caution fill:#ffa64d,stroke:#d97706,color:#fff
    classDef primary fill:#2563eb,stroke:#1e40af,color:#fff
```

---    style TFLite fill:#4d94ff,stroke:#333,stroke-width:2px
```

---

## 🚀 Key Features

### 1. **Perspective-Aware Obstacle Detection**
Unlike simple object detection, Eye for Blind uses a **trapezoidal projection** that maps the 2D camera image to the 3D ground plane. This allows the app to:
- Ignore objects that are not in the user's immediate walking path.
- Prioritize hazards based on their physical distance (Near, Mid, Far tiers).
- Provide direction-specific instructions ("Move Left", "Object on Right") instead of just naming the object.

### 2. **Real-Time Guidance Engine**
The app runs a high-performance C++ Worklet thread to process frames with sub-100ms latency.
- **YOLOv8n Integration**: Detects 80+ classes of objects including cars, people, chairs, and traffic lights.
- **Motion Analysis**: Detects if an object is stationary, approaching, or moving away.

### 3. **Smart Path Guidance**
Integrated with **OSRM (Open Source Routing Machine)** and **MapLibre GL**:
- Users can set a destination via voice or touch on a guided map.
- The app provides GPS-derived heading guidance ("Continue forward", "Turn slightly left").
- **GPU Optimization**: To ensure smooth performance on older devices (e.g., Snapdragon 665), the MapView is automatically suspended when switching to the Camera view to free up GPU resources for AI inference.

### 4. **Accessible Design**
- Full screen Reader (TalkBack/VoiceOver) support.
- High-contrast UI with large touch targets.
- Intelligent TTS queue management (interrupts old messages for critical alerts).

---

## 🛠️ Technical Stack

- **Framework**: [React Native](https://reactnative.dev/) (TypeScript)
- **Vision**: [react-native-vision-camera](https://github.com/mrousavy/react-native-vision-camera)
- **Machine Learning**: [react-native-fast-tflite](https://github.com/mrousavy/react-native-fast-tflite) (TensorFlow Lite with GPU Delegate)
- **Maps**: [MapLibre GL](https://maplibre.org/) & [OSRM](http://project-osrm.org/)
- **State Management**: React Hooks & Refs for low-overhead high-frequency updates.
- **Database**: SQLite (via [react-native-quick-sqlite](https://github.com/margelo/react-native-quick-sqlite)) for trip history.

---

## ⚙️ Performance Tuning for Older Hardware

The app is optimized for mid-range devices from 2019+ (e.g., Snapdragon 665):
- **Frame Skipping**: Detection runs at a target 5 FPS, which is plenty for walking speed while saving battery and preventing thermal throttling.
- **Hardware Acceleration**: Uses Android NNAPI or GPU delegates where available.
- **Memory Management**: Low-level C++ worklets minimize the garbage collection impact on the JS thread.

---

## 📦 Installation & Setup

1. **Clone the repo**
2. **Install dependencies**: `npm install`
3. **Patch native modules**: `npx patch-package` (includes critical fixes for TTS on iOS and TFLite on Android)
4. **iOS Setup**: `cd ios && pod install`
5. **Run**: `npm run android` or `npm run ios`

---

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.