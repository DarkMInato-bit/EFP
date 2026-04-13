# Eye For Blind - Technical Comprehensive Report

This report provides a deep-dive analysis of the **Eye For Blind** codebase. It is designed to help technical team members and stakeholders understand every component, logical flow, and architectural decision in the project.

---

## 1. Project Architecture & Stack
The application is built using a modern **React Native** (CLI) architecture with **TypeScript**.

### Core Stack:
- **Framework**: React Native 0.7x
- **Language**: TypeScript (Strongly typed for stability)
- **Database**: SQLite (via `react-native-sqlite-2`) for local persistence.
- **Navigation**: React Navigation (Native Stacks & Bottom Tabs).
- **Vision/Camera**: `react-native-vision-camera` for real-time guidance.
- **Mapping**: `maplibre-react-native` (Open-source mapping engine).
- **Design System**: Vanilla CSS-in-JS (StyleSheet) with a centralized theme.

---

## 2. Navigation Architecture
The navigation is hierarchical, ensuring a secure and structured user experience.

### Navigation Hierarchy:
```mermaid
graph TD
    A[Root: AppNavigator] --> B(Onboarding Stack)
    A --> C(Auth Stack)
    A --> D(Permission Stack)
    A --> E(Main: Tab Navigator)
    
    B --> B1[Splash]
    B --> B2[Intro]
    
    C --> C1[SignIn]
    C --> C2[SignUp]
    C --> C3[UserSelection]
    C --> C4[ResetPassword]
    
    D --> D1[Location]
    D --> D2[Camera]
    D --> D3[Microphone]
    
    E --> E1[Home]
    E --> E2[Map]
    E --> E3[NavigationAssistant]
    E --> E4[History]
    E --> E5[Profile]
```

---

## 3. Database Schema & Logic (`src/database/`)
The database is the backbone of the app's persistent features (Authentication, History, Notifications).

### Tables:
1. **`users`**: Stores identity data (`fullname`, `email`, `password`, `userType`).
2. **`trips`**: Logs navigation history (`location`, `date`, `time`, `distance`). Includes a `user_email` foreign key for multi-user support.
3. **`notifications`**: Stores system and alert messages with read/unread status.
4. **`session`**: A singleton table that stores the current user's email to maintain persistent login.
5. **`app_metadata`**: Stores generic key-value pairs (e.g., preference flags).

### Core Functions in `userDatabase.ts`:
- **`validateUser`**: Handles the login logic by comparing input with stored credentials.
- **`saveTrip`**: Captures navigation data and writes it to SQLite.
- **`getUserStats`**: Calculates dashboard totals (Trips vs Distance) using SQL aggregations.

---

## 4. File-by-File Breakdown

### A. Core Navigation (`src/navigation/`)
- **`AppNavigator.tsx`**: The master router. Controls access between Auth flow and Main app flow.
- **`MainTabNavigator.tsx`**: Defines the bottom tabs. Uses a `CustomTabBar`.
- **`CustomTabBar.tsx`**: A bespoke UI component. It creates a "floating" effect and features a central "Action Button" for the camera-based navigation.

### B. Authentication Screens (`src/screens/auth/`)
- **`SignInScreen.tsx`**: Login form. Includes session management logic.
- **`SignUpScreen.tsx`**: Registration flow.
- **`UserSelectionScreen.tsx`**: A unique onboarding step where users choose their visual profile (Blind/Low Vision/Blurred Vision) to customize the app's behavior.
- **`ResetPasswordScreen.tsx`**: UI for password recovery.

### C. Main Feature Screens (`src/screens/main/`)
- **`HomeScreen.tsx`**: The dashboard. Shows user stats (fetched from SQLite) and quick-action buttons.
- **`MapViewScreen.tsx`**: Interactive map. Users long-press to drop pins for their destination. Integrates `MapLibreGL`.
- **`NavigationScreen.tsx`**: The core AI/Vision feature. Activates the back camera using `Vision Camera`. It captures the start/end parameters and saves the session to the trip history.
- **`HistoryScreen.tsx`**: Displays a scrollable list of all previous trips stored in the database.
- **`ProfileScreen.tsx`**: Manages personal info and provides the logout functionality.
- **`NotificationsScreen.tsx`**: A dedicated "Inbox" for alerts and welcome messages.

### D. Styling & Theming (`src/styles/`)
The project uses a **Static Light Theme** architecture:
- **`theme/theme.ts`**: The source of truth for all colors (`COLORS.primary`, `COLORS.background`, etc.).
- **`theme/globalStyles.ts`**: Shared UI components like primary buttons, gradients, and full-screen layouts.
- **Screen Styles**: Every screen has its own dedicated `.ts` style file (e.g., `homeStyle.ts`) to keep the components clean and maintainable.

---

## 5. Logical Flows

### 1. The Authentication Journey
- User starts at `Splash` (Logo animation).
- Moves to `Intro` (Feature highlights).
- `SignIn` checks `SQLite` via `validateUser`.
- If credentials match, `setSession(email)` is called, and the user enters the `Main` app.

### 2. The Navigation Flow
1. User goes to **Map**.
2. Long-presses a location to set a destination.
3. Clicks **Start Navigation**.
4. The app passes the coordinates to `NavigationScreen`.
5. `NavigationScreen` opens the camera and instantly **saves the trip** in the database so it's not lost.

---

## 6. Technical Implementation Details

### Custom Tab Bar Logic:
The `CustomTabBar` uses `absolute` positioning and `shadow` properties to achieve a premium "Glassmorphism" look. The center button is elevated using a negative `marginTop` to ensure it stands out for visually impaired users who prefer tactile or prominent UI elements.

### Camera Permission Handling:
The app uses a proactive permission flow. Before accessing the navigation camera, it checks the permission status. If denied, it directs the user to the `PermissionCameraScreen` to explain why the feature is necessary.

---

## 7. How to Explain this to your Group
1. **Highlight the "Offline-First" approach**: Explain that by using SQLite, the app works without a server for critical tasks like history and auth.
2. **Focus on Accessibility**: Mention how the large text, high-contrast colors (Static Light Theme), and prominent buttons are designed specifically for the target audience.
3. **The Center Button**: Point out that the navigation is always accessible via the central "Action Button" on the navbar, making it the focal point of the UX.
4. **Security**: Mention that session management ensures users don't have to log in every time the app opens.

---
*Comprehensive Report prepared by Antigravity*
