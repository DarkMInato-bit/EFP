# Advanced Navigation Logic Proposal: Collision Zone Monitoring

This document outlines the proposed "Collision Zone" (Region of Interest) logic for the Eye For Blind application, detailing its implementation, feasibility, and impact on functionality.

---

## 1. Core Logic: The "Safety Corridor"

Instead of providing a descriptive commentary on every object detected in the camera's field of view, the system implements a **Region of Interest (ROI)** known as the "Safety Corridor."

### How it Works:
1.  **Zone Definition**: A virtual rectangle is defined in the center-bottom of the camera frame (the area most likely to contain immediate walking hazards).
2.  **Bounding Box Collision**: Every object detected by the AI (TFLite/YOLO) generates a bounding box. 
3.  **Intersection Check**: The system calculates if the object's bounding box intersects with the Safety Corridor.
    - **No Intersection**: The object is considered "Peripheral" and handled with low-priority audio or ignored.
    - **Intersection Detected**: The object is considered a "Potential Collision."

### Vertical Segmentation (Ground vs. Head-Height):
By adding vertical zones, the system can distinguish between:
- **Bottom Zone**: Trip hazards (potholes, low curbs, bags).
- **Top Zone**: Overhanging hazards (tree branches, low-hanging signs).

---

## 2. Functionality & Feasibility Analysis

### Functionality Rating: **9.5 / 10**
Implementing this logic moves the application from a "General Image Describer" to a "Precision Navigation Assistant."

- **Precision**: Eliminates noise from side-walk objects that aren't in the path.
- **Cognitive Load**: Significant reduction in audio "chatter," which is less exhausting for the user.
- **Safety**: Uses industrial-grade robotics principles (Collision ROI) to prioritize danger.

### Feasibility: **High**
- **Performance**: Very high feasibility. The coordinate math for collision checks is computationally cheap and runs instantly on modern smartphones.
- **Reliability**: Higher than descriptive logic because it provides a consistent "binary" state (Safe vs. Warning).
- **Risk Mitigation**: The primary risk is camera misalignment. This can be mitigated using the phone's built-in **Gyroscope** to ensure the user is holding the phone at a level angle.

---

## 3. Comparison of Approaches

| Feature | Current Logic (Descriptive) | Proposed Logic (Collision Zone) |
| :--- | :--- | :--- |
| **Alert Trigger** | Any detected object | Object entering Safety Corridor |
| **Audio Feedback** | High volume, constant | Selective, critical alerts |
| **Complexity** | Moderate | High (requires spatial math) |
| **Trust Factor** | Low (too many false alerts) | High (only alerts on danger) |

---

## 4. Proposed Implementation Plan

### Step 1: Update `NavigationEngine.ts`
Modify the engine to accept a `SafeZone` configuration and implement an `isColliding()` helper function.

### Step 2: Integrate Gyroscope
Use `react-native-sensors` to detect the device pitch. If the phone is tilted more than 30 degrees from vertical, trigger a TTS alert: *"Please hold your device straight for accurate navigation."*

### Step 3: Priority Filtering
Update the instruction generator to prioritize objects *inside* the collision zone over larger objects *outside* the zone.

## 5. Technical Logic Specification

To ensure high feasibility and consistent performance, the following mathematical logic is used for the Collision Engine.

### A. Collision Detection Math
An object is considered a "Collision" if its bounding box $(x_1, y_1, x_2, y_2)$ overlaps with the $SafeZone$ $(S_{x1}, S_{y1}, S_{x2}, S_{y2})$.

**Algorithm:**
```typescript
function checkCollision(obj: BoundingBox, zone: SafeZone): boolean {
    const horizontalOverlap = obj.x1 < zone.x2 && obj.x2 > zone.x1;
    const verticalOverlap = obj.y1 < zone.y2 && obj.y2 > zone.y1;
    return horizontalOverlap && verticalOverlap;
}
```

### B. Spatial Zone Logic
The frame is divided into a $5 \times 3$ grid to provide granular feedback.

| Zone | X-Range (Normalized) | Instruction Action |
| :--- | :--- | :--- |
| **Far Left** | $0.0 - 0.2$ | Peripheral - Ignore |
| **Left** | $0.2 - 0.4$ | Warning - Step Right |
| **Center** | $0.4 - 0.6$ | **CRITICAL** - Stop/Avoid |
| **Right** | $0.6 - 0.8$ | Warning - Step Left |
| **Far Right** | $0.8 - 1.0$ | Peripheral - Ignore |

### C. Movement Pattern Analysis (Dynamic Safety)
We track the **Area** ($A = width \times height$) over a 5-frame window to determine the "Rate of Closure."

- **Approaching**: $A_{now} > A_{prev} \times 1.25$ (Critical Alert)
- **Stationary**: $A_{now} \approx A_{prev}$ (Standard Alert)
- **Moving Away**: $A_{now} < A_{prev} \times 0.75$ (Informational Only)

---

> [!NOTE]
> This logic is designed to supplement, not replace, traditional mobility tools like white canes. It acts as an advanced "environmental radar" to provide information that a cane cannot (e.g., objects at head height).
