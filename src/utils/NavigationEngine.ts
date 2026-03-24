import { COCO_LABELS } from './cocoLabels';

// Mirroring the Python script's object priorities
const OBJECT_PRIORITIES: Record<string, number> = {
  person: 10,
  car: 9,
  truck: 9,
  bus: 8,
  motorcycle: 7, // YOLOv10 uses 'motorcycle' instead of 'motorbike'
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
  area: number;     // calculated in worklet
  centerX: number;  // calculated in worklet
}

export class NavigationEngine {
  private detectionHistory: DetectionHistoryItem[] = [];
  private lastInstructionTime: number = 0;
  private minInstructionInterval: number = 1000; // 1 second in ms
  private lastInstruction: string = 'Analyzing...';
  private frameWidth: number = 640;
  private frameHeight: number = 640;

  constructor(frameWidth: number = 640, frameHeight: number = 640) {
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
  }

  private getDistance(area: number, objClass: string): 'very close' | 'close' | 'far' {
    const thresholds: Record<string, { close: number; medium: number }> = {
      person: { close: 50000, medium: 20000 },
      car: { close: 80000, medium: 30000 },
      default: { close: 40000, medium: 15000 },
    };

    const t = thresholds[objClass] || thresholds['default'];
    if (area > t.close) return 'very close';
    if (area > t.medium) return 'close';
    return 'far';
  }

  private analyzeMovement(recent: DetectionHistoryItem[]): 'approaching' | 'moving away' | 'stationary' | 'unknown' {
    if (recent.length < 3) return 'unknown';
    
    // We take the last 3 items, which are at the end of the array
    const sizes = recent.slice(-3).map(d => d.area || 0);
    
    if (sizes[2] > sizes[0] * 1.2) return 'approaching';
    if (sizes[2] < sizes[0] * 0.8) return 'moving away';
    return 'stationary';
  }

  private getZones(w: number) {
    return {
      far_left: [0, w * 0.2],
      left: [w * 0.2, w * 0.4],
      center: [w * 0.4, w * 0.6],
      right: [w * 0.6, w * 0.8],
      far_right: [w * 0.8, w],
    };
  }

  public generateInstruction(detections: NavigationDetection[]): string | null {
    const now = Date.now();
    
    // Throttle instructions
    if (now - this.lastInstructionTime < this.minInstructionInterval) {
      return null; // Signals the UI to keep the old instruction and NOT speak
    }

    let instruction = '';

    if (!detections || detections.length === 0) {
      instruction = 'Path clear. Continue forward carefully.';
    } else {
      // Find the primary object based on priority * area
      const primary = detections.reduce((prev, curr) => {
        const prevPriority = OBJECT_PRIORITIES[prev.className] || 1;
        const currPriority = OBJECT_PRIORITIES[curr.className] || 1;
        
        const prevScore = prevPriority * prev.area;
        const currScore = currPriority * curr.area;
        
        return currScore > prevScore ? curr : prev;
      });

      const zones = this.getZones(this.frameWidth);
      const cx = primary.centerX;

      let h_pos = '';
      let h_act = '';

      if (cx < zones.far_left[1]) {
        h_pos = 'far left';
        h_act = 'Safe to continue straight';
      } else if (cx < zones.left[1]) {
        h_pos = 'left';
        h_act = 'Step slightly right';
      } else if (cx < zones.center[1]) {
        h_pos = 'center left';
        h_act = 'Step right';
      } else if (cx < zones.right[1]) {
        h_pos = 'center right';
        h_act = 'Step left';
      } else if (cx < zones.far_right[1]) {
        h_pos = 'right';
        h_act = 'Step slightly left';
      } else {
        h_pos = 'far right';
        h_act = 'Safe to continue straight';
      }

      const distance = this.getDistance(primary.area, primary.className);

      // Add to history (max 5 items)
      this.detectionHistory.push({
        class: primary.className,
        area: primary.area,
        centerX: cx,
      });
      if (this.detectionHistory.length > 5) {
        this.detectionHistory.shift();
      }

      const movement = this.analyzeMovement(this.detectionHistory);
      const objName = primary.className.replace('_', ' ');

      if (distance === 'very close') {
        if (movement === 'approaching') {
          instruction = `CAUTION! ${objName} very close and approaching on ${h_pos}. ${h_act} immediately.`;
        } else {
          instruction = `CAUTION! ${objName} very close on ${h_pos}. ${h_act} carefully.`;
        }
      } else if (distance === 'close') {
        if (movement === 'approaching') {
          instruction = `Alert: ${objName} approaching on ${h_pos}. ${h_act}.`;
        } else {
          instruction = `${objName} detected on ${h_pos}. ${h_act}.`;
        }
      } else {
        instruction = `${objName} ahead on ${h_pos}. ${h_act} when needed.`;
      }

      // Add total count if more than 1
      if (detections.length > 1) {
        instruction += ` ${detections.length} objects detected total.`;
      }
    }

    this.lastInstruction = instruction;
    this.lastInstructionTime = now;
    
    return instruction;
  }
}
