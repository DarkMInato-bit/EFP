// import { COCO_LABELS } from './cocoLabels';

// const OBJECT_PRIORITIES: Record<string, number> = {
//   person: 10,
//   car: 9,
//   truck: 9,
//   bus: 8,
//   motorcycle: 7,
//   bicycle: 6,
//   'traffic light': 5,
//   'stop sign': 8,
//   chair: 3,
//   bench: 3,
//   'potted plant': 2,
//   'fire hydrant': 4,
// };

// interface DetectionHistoryItem {
//   class: string;
//   area: number;
//   centerX: number;
// }

// export interface NavigationDetection {
//   classId: number;
//   className: string;
//   score: number;
//   area: number;     // pixel-space area relative to MODEL_INPUT_SIZE (320x320)
//   centerX: number;  // pixel-space centerX relative to MODEL_INPUT_SIZE (320)
// }

// // ✅ Zones and area thresholds are now relative to MODEL_INPUT_SIZE (320)
// // Previously used 640 — halved to match YOLOv8n at 320x320 input
// const MODEL_INPUT_SIZE = 320;

// export class NavigationEngine {
//   private detectionHistory: DetectionHistoryItem[] = [];
//   private lastInstructionTime: number = 0;
//   private readonly minInstructionInterval: number = 1000;
//   private lastInstruction: string = 'Analyzing...';

//   private getDistance(area: number, objClass: string): 'very close' | 'close' | 'far' {
//     // Thresholds halved from 640-space values since input is now 320x320
//     // (320x320 = 1/4 the pixel area of 640x640, so thresholds scale accordingly)
//     const thresholds: Record<string, { close: number; medium: number }> = {
//       person: { close: 12500, medium: 5000 },
//       car: { close: 20000, medium: 7500 },
//       truck: { close: 20000, medium: 7500 },
//       bus: { close: 20000, medium: 7500 },
//       default: { close: 10000, medium: 3750 },
//     };

//     const t = thresholds[objClass] ?? thresholds['default'];
//     if (area > t.close) return 'very close';
//     if (area > t.medium) return 'close';
//     return 'far';
//   }

//   private analyzeMovement(
//     recent: DetectionHistoryItem[]
//   ): 'approaching' | 'moving away' | 'stationary' | 'unknown' {
//     if (recent.length < 3) return 'unknown';
//     const sizes = recent.slice(-3).map(d => d.area);
//     if (sizes[2] > sizes[0] * 1.2) return 'approaching';
//     if (sizes[2] < sizes[0] * 0.8) return 'moving away';
//     return 'stationary';
//   }

//   private getZones() {
//     // centerX from YOLOv8n parser is in 0–320 pixel space
//     const w = MODEL_INPUT_SIZE;
//     return {
//       far_left: [0, w * 0.2],
//       left: [w * 0.2, w * 0.4],
//       center: [w * 0.4, w * 0.6],
//       right: [w * 0.6, w * 0.8],
//       far_right: [w * 0.8, w],
//     };
//   }

//   public generateInstruction(detections: NavigationDetection[]): string | null {
//     const now = Date.now();
//     if (now - this.lastInstructionTime < this.minInstructionInterval) return null;

//     let instruction = '';

//     if (!detections || detections.length === 0) {
//       instruction = 'Path clear. Continue forward carefully.';
//     } else {
//       // Primary = highest priority * area score
//       const primary = detections.reduce((prev, curr) => {
//         const prevScore = (OBJECT_PRIORITIES[prev.className] ?? 1) * prev.area;
//         const currScore = (OBJECT_PRIORITIES[curr.className] ?? 1) * curr.area;
//         return currScore > prevScore ? curr : prev;
//       });

//       const zones = this.getZones();
//       const cx = primary.centerX;

//       let h_pos = '';
//       let h_act = '';

//       if (cx < zones.far_left[1]) { h_pos = 'far left'; h_act = 'Safe to continue straight'; }
//       else if (cx < zones.left[1]) { h_pos = 'left'; h_act = 'Step slightly right'; }
//       else if (cx < zones.center[1]) { h_pos = 'center left'; h_act = 'Step right'; }
//       else if (cx < zones.right[1]) { h_pos = 'center right'; h_act = 'Step left'; }
//       else if (cx < zones.far_right[1]) { h_pos = 'right'; h_act = 'Step slightly left'; }
//       else { h_pos = 'far right'; h_act = 'Safe to continue straight'; }

//       const distance = this.getDistance(primary.area, primary.className);

//       this.detectionHistory.push({
//         class: primary.className,
//         area: primary.area,
//         centerX: cx,
//       });
//       if (this.detectionHistory.length > 5) this.detectionHistory.shift();

//       const movement = this.analyzeMovement(this.detectionHistory);
//       const objName = primary.className.replace('_', ' ');

//       if (distance === 'very close') {
//         instruction = movement === 'approaching'
//           ? `CAUTION! ${objName} very close and approaching on ${h_pos}. ${h_act} immediately.`
//           : `CAUTION! ${objName} very close on ${h_pos}. ${h_act} carefully.`;
//       } else if (distance === 'close') {
//         instruction = movement === 'approaching'
//           ? `Alert: ${objName} approaching on ${h_pos}. ${h_act}.`
//           : `${objName} detected on ${h_pos}. ${h_act}.`;
//       } else {
//         instruction = `${objName} ahead on ${h_pos}. ${h_act} when needed.`;
//       }

//       if (detections.length > 1) {
//         instruction += ` ${detections.length} objects detected total.`;
//       }
//     }

//     this.lastInstruction = instruction;
//     this.lastInstructionTime = now;
//     return instruction;
//   }
// }

import { COCO_LABELS } from './cocoLabels';

const OBJECT_PRIORITIES: Record<string, number> = {
  person: 10,
  car: 9,
  truck: 9,
  bus: 8,
  motorcycle: 7,
  bicycle: 6,
  'traffic light': 5,
  'stop sign': 8,
  chair: 3,
  bench: 3,
  'potted plant': 2,
  'fire hydrant': 4,
};

interface DetectionHistoryItem {
  class: string;
  area: number;
  centerX: number;
}

export interface NavigationDetection {
  classId: number;
  className: string;
  score: number;
  area: number;     // normalized 0-1 (w*h from model output)
  centerX: number;  // normalized 0-1 (cx from model output)
}

export class NavigationEngine {
  private detectionHistory: DetectionHistoryItem[] = [];
  private lastInstructionTime: number = 0;
  private readonly minInstructionInterval: number = 1000;
  private lastInstruction: string = 'Analyzing...';
  private smoothedScores: Map<string, number> = new Map();
  private readonly smoothingFactor = 0.4;

  // ─── Score Smoothing ───────────────────────────────────
  private smoothScore(className: string, rawScore: number): number {
    const prev = this.smoothedScores.get(className) ?? rawScore;
    const smoothed = prev * (1 - this.smoothingFactor) + rawScore * this.smoothingFactor;
    this.smoothedScores.set(className, smoothed);
    return smoothed;
  }

  // ─── Distance from normalized area ────────────────────
  private getDistance(area: number, objClass: string): 'very close' | 'close' | 'far' {
    // area = w*h in normalized 0-1 space
    // e.g. a person taking up ~12% of frame = very close
    const thresholds: Record<string, { close: number; medium: number }> = {
      person: { close: 0.12, medium: 0.05 },
      car: { close: 0.20, medium: 0.08 },
      truck: { close: 0.20, medium: 0.08 },
      bus: { close: 0.20, medium: 0.08 },
      motorcycle: { close: 0.10, medium: 0.04 },
      bicycle: { close: 0.10, medium: 0.04 },
      'stop sign': { close: 0.08, medium: 0.03 },
      default: { close: 0.10, medium: 0.04 },
    };

    const t = thresholds[objClass] ?? thresholds['default'];
    if (area > t.close) return 'very close';
    if (area > t.medium) return 'close';
    return 'far';
  }

  // ─── Movement from history ─────────────────────────────
  private analyzeMovement(
    recent: DetectionHistoryItem[]
  ): 'approaching' | 'moving away' | 'stationary' | 'unknown' {
    if (recent.length < 3) return 'unknown';
    const sizes = recent.slice(-3).map(d => d.area);
    if (sizes[2] > sizes[0] * 1.2) return 'approaching';
    if (sizes[2] < sizes[0] * 0.8) return 'moving away';
    return 'stationary';
  }

  // ─── Zones in normalized 0-1 space ────────────────────
  private getZone(centerX: number): { position: string; action: string } {
    if (centerX < 0.2) return { position: 'far left', action: 'Safe to continue straight' };
    if (centerX < 0.4) return { position: 'left', action: 'Step slightly right' };
    if (centerX < 0.5) return { position: 'center left', action: 'Step right' };
    if (centerX < 0.6) return { position: 'center', action: 'Slow down' };
    if (centerX < 0.8) return { position: 'right', action: 'Step slightly left' };
    return { position: 'far right', action: 'Safe to continue straight' };
  }

  // ─── Main instruction generator ───────────────────────
  public generateInstruction(detections: NavigationDetection[]): string | null {
    const now = Date.now();
    if (now - this.lastInstructionTime < this.minInstructionInterval) return null;

    let instruction = '';

    if (!detections || detections.length === 0) {
      instruction = 'Path clear. Continue forward carefully.';
    } else {
      // Select primary object: highest (priority * smoothed_score * area)
      const primary = detections.reduce((prev, curr) => {
        const prevPriority = OBJECT_PRIORITIES[prev.className] ?? 1;
        const currPriority = OBJECT_PRIORITIES[curr.className] ?? 1;
        const prevSmoothed = this.smoothScore(prev.className, prev.score);
        const currSmoothed = this.smoothScore(curr.className, curr.score);
        const prevRank = prevPriority * prevSmoothed * prev.area;
        const currRank = currPriority * currSmoothed * curr.area;
        return currRank > prevRank ? curr : prev;
      });

      const zone = this.getZone(primary.centerX);
      const distance = this.getDistance(primary.area, primary.className);

      // Update history
      this.detectionHistory.push({
        class: primary.className,
        area: primary.area,
        centerX: primary.centerX,
      });
      if (this.detectionHistory.length > 5) this.detectionHistory.shift();

      const movement = this.analyzeMovement(this.detectionHistory);
      const objName = primary.className.replace(/_/g, ' ');

      // Build instruction based on distance + movement
      if (distance === 'very close') {
        if (movement === 'approaching') {
          instruction = `CAUTION! ${objName} very close and approaching on ${zone.position}. ${zone.action} immediately.`;
        } else {
          instruction = `CAUTION! ${objName} very close on ${zone.position}. ${zone.action} carefully.`;
        }
      } else if (distance === 'close') {
        if (movement === 'approaching') {
          instruction = `Alert: ${objName} approaching on ${zone.position}. ${zone.action}.`;
        } else {
          instruction = `${objName} detected on ${zone.position}. ${zone.action}.`;
        }
      } else {
        instruction = `${objName} ahead on ${zone.position}. ${zone.action} when needed.`;
      }

      // Append total count if multiple objects
      if (detections.length > 1) {
        instruction += ` ${detections.length} objects detected total.`;
      }
    }

    this.lastInstruction = instruction;
    this.lastInstructionTime = now;
    return instruction;
  }

  // ─── Utility ──────────────────────────────────────────
  public getLastInstruction(): string {
    return this.lastInstruction;
  }

  public reset(): void {
    this.detectionHistory = [];
    this.smoothedScores.clear();
    this.lastInstructionTime = 0;
    this.lastInstruction = 'Analyzing...';
  }
}