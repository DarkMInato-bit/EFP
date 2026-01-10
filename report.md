# EyeForBlind: Technical System & Accessibility Report

This report provides a comprehensive overview of the **EyeForBlind** application architecture, data flows, and technical requirements for a potential mapping system migration, along with an accessibility audit for the primary target audience (blind and visually impaired users).

---

## 1. Database System & Data Flow

The application utilizes a local SQLite database (`eye_for_blind.db`) for high-speed, offline-capable data persistence.

### Database Schema Overview
The system is composed of five core tables:

```mermaid
erDiagram
    USERS ||--o{ TRIPS : "owns"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ APP_METADATA : "configures"
    USERS {
        int id PK
        string fullname
        string email UK
        string password
        string userType
    }
    TRIPS {
        int id PK
        string user_email FK
        string location
        string date
        string time
        string distance
    }
    SESSION {
        int id PK "Fixed to 1"
        string email
    }
    NOTIFICATIONS {
        int id PK
        string user_email FK
        string title
        string message
        string time
        string icon
        string color
        int is_read
    }
    APP_METADATA {
        string user_email PK
        string key PK
        string value
    }
```

### System Data Flows
1.  **Authentication Flow**: Credentials entered -> `validateUser` -> Session stored in `SESSION` table -> Redirect to Dashboard.
2.  **State Persistence**: App Startup -> `SplashScreen` checks `SESSION` table -> Auto-login if email exists.
3.  **Navigation History**: `NavigationScreen` completes -> `saveTrip` records coordinates and distance to `TRIPS` table -> Filtered by current session email.
4.  **Notification System**: Dashboard/Splash init -> `getNotifications` fetches alerts -> `APP_METADATA` tracks if specific alerts (like "Welcome") have already been triggered to prevent duplicates.

---

## 2. Mapping Migration: LibreMaps to Google Maps

Currently, the app uses **MapLibre** for its mapping needs. Switching to **Google Maps** (`react-native-maps`) would involve the following technical changes:

### Technical Requirements
- **Dependency Shift**: Replace `@maplibre/maplibre-react-native` with `react-native-maps`.
- **API Configuration**:
    - Obtain an API Key from the Google Cloud Console.
    - **Android**: Configure `com.google.android.geo.API_KEY` in `AndroidManifest.xml`.
    - **iOS**: Enable Google Maps in `AppDelegate.mm` via `[GMSServices provideAPIKey:@"YOUR_KEY"]`.

### Implementation Changes
| Feature | MapLibre Implementation | Google Maps Change |
| :--- | :--- | :--- |
| **Main Map** | `<MapLibreGL.MapView>` | `<MapView provider={PROVIDER_GOOGLE}>` |
| **Camera/View** | `<MapLibreGL.Camera>` | `initialRegion` or `animateToRegion` |
| **Markers** | `<MapLibreGL.PointAnnotation>` | `<Marker coordinate={{lat, lng}}>` |
| **Positioning** | `centerCoordinate={[lng, lat]}` | `region={{latitude, longitude, ...}}` |

> [!IMPORTANT]
> Google Maps provides better POI (Point of Interest) data and Street View, which are highly beneficial for generating more accurate audio descriptions for blind users compared to MapLibre's open-source tile sets.

---

## 3. UI Rating & Accessibility Analysis

Since this application is designed for **blind and visually impaired persons**, visual aesthetics are secondary to **auditory feedback** and **tactile logic**.

### Accessibility Rating: 7.2 / 10

#### Strengths (The "Good"):
- **High Contrast**: The use of `#3282B8` (Primary Blue) on `#FFFFFF` (White) and `#F7F9FC` (Soft Gray) follows AAA accessibility standards for visual contrast.
- **Floating Navbar**: The large, centered "Scan" button is easy to locate by muscle memory.
- **Semantic Labels**: Buttons and interactive areas use clear text, which Screen Readers (TalkBack/VoiceOver) can easily pick up.

#### Areas for Improvement (The "Critical"):
1.  **Auditory Feedback (TTS)**: While the UI looks premium, it lacks deep Text-to-Speech (TTS) integration. A blind person cannot read "Keep your camera straight" on the screen.
2.  **Tactile Mapping**: Selecting a destination via "Long Press" on a map is nearly impossible for a blind user without haptic/audio feedback confirming the selected coordinate.
3.  **Voice Interaction**: The app would benefit significantly from a "Voice Search" for destinations to eliminate the need for complex map interactions.

### Recommendations for Final Production:
- **TTS Engine**: Integrate `react-native-tts` to read out notifications, navigation steps, and menu options automatically.
- **Haptic Feedback**: Use `react-native-haptic-feedback` to vibrate when the user nears an obstacle or successfully selects a menu item.
- **Simplified Navigation**: Implement a "Blind Mode" where the map is hidden, replaced by a large, voice-activated destination input.

---

## 4. Class Diagram & Architectural Analysis

Based on the actual codebase implementation, the system architecture can be represented as follows. This diagram maps the logical components (as seen in your friend's version) to our functional React Native structure.

### Project Class Diagram
```mermaid
classDiagram
    class Database_Layer {
        +User userInterface
        +Trip tripInterface
        +Notification notificationInterface
        +initUserTable()
        +saveTrip()
        +getNotifications()
        +setMetadata()
    }

    class Navigation_Control {
        <<NavigationScreen>>
        +destination: string
        +hasPermission: bool
        +processFrame()
        +calculateDistance()
    }

    class Mapping_Service {
        <<MapViewScreen>>
        +startLocation: LatLng
        +endLocation: LatLng
        +handleMapPress()
        +startRoute()
    }

    class Camera_Manager {
        <<VisionCamera>>
        +isActive: bool
        +device: CameraDevice
        +requestPermission()
        +captureFrame()
    }

    class Audio_Feedback {
        <<TTS_Hooks>>
        +pitch: float
        +rate: float
        +speak(text)
        +stop()
    }

    class Notification_System {
        <<NotificationsScreen>>
        +notifications: List
        +refresh()
        +markAsRead()
    }

    Navigation_Control ..> Database_Layer : uses
    Navigation_Control ..> Camera_Manager : commands
    Navigation_Control ..> Audio_Feedback : triggers
    Mapping_Service ..> Navigation_Control : initiates
    Notification_System ..> Database_Layer : fetches
```

### Analysis vs. Your Friend's Diagram
Your friend's diagram is an excellent high-level **logical design**. Here is how it compares to our actual **physical implementation**:

1.  **Distributed Logic**: In our project, the `Navigation Controller` is implemented within the `NavigationScreen`, and the `Object Detector` is handled by the `react-native-vision-camera` feed integration.
2.  **State Management**: While the friend's diagram shows a `currentSessionId` inside a controller, we store our session globally in a dedicated `session` database table, allowing for persistent login across app restarts.
3.  **Encapsulation**: Your friend's `User` class groups settings and preferences. In our code, this is handled through the `userDatabase.ts` module using optimized `metadata` keys.
4.  **Audio Feedback**: We correctly follow your friend's "Audio Feedback" design by using a dedicated volume control and TTS (Text-to-Speech) architecture to ensure the app remains eyes-free.

---
*Report Updated: January 10, 2026*
