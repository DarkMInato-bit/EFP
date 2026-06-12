import { COCO_LABELS } from './cocoLabels';

// ─────────────────────────────────────────────────────────────────────────────
// TRAPEZOID — normalized 0-1 coordinates
//
// Shape (matches Python script + user's hand-drawn correction):
//
//         xTopLeft ──── xTopRight          ← yMin  (vanishing point / horizon)
//              \                /
//               \              /
//  xBottomLeft ──────────────── xBottomRight  ← yMax  (bottom of screen, flat)
//
//  • Bottom edge is a FLAT horizontal line anchored to the ground
//  • Wide at bottom (near), narrow at top (far)
//  • yMax stops just above the bottom nav-bar (~0.88 in portrait)
// ─────────────────────────────────────────────────────────────────────────────
export const TRAPEZOID = {
  yMin: 0.40,   // horizon line — top of the danger zone (far)
  yMax: 0.88,   // bottom of camera view (above nav-bar) — FLAT baseline (near)
  xTopLeft: 0.43,   // narrow, far-left  shoulder
  xTopRight: 0.62,   // narrow, far-right shoulder
  xBottomLeft: 0.02,   // wide,   near-left  edge
  xBottomRight: 0.98,   // wide,   near-right edge
};

// ─────────────────────────────────────────────────────────────────────────────
// Timing & motion constants
// ─────────────────────────────────────────────────────────────────────────────
// Minimum gap between *announcements of the same kind*. Lower for critical
// (near tier) alerts so safety messages aren't held back by the previous
// "Heads up" still being throttled. Higher for mid/general updates so the
// user isn't spammed with repeats.
const MIN_INTERVAL_NEAR = 400;     // critical: "Stop" / "Move left" — almost instant
const MIN_INTERVAL_GENERAL = 1200; // everything else
const APPROACH_FACTOR = 1.25;
const AWAY_FACTOR = 0.75;
const MAX_HISTORY = 5;

// ─────────────────────────────────────────────────────────────────────────────
// Priority table
// ─────────────────────────────────────────────────────────────────────────────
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
  pole: 3,
};

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface DetectionHistoryItem {
  class: string;
  area: number;
  centerX: number;
}

export interface NavigationDetection {
  classId: number;
  className: string;
  score: number;
  area: number;   // fraction of frame, normalised 0-1
  centerX: number;   // 0-1
  centerY: number;   // 0-1
  x1: number;   // 0-1  left edge
  y1: number;   // 0-1  top edge
  x2: number;   // 0-1  right edge
  y2: number;   // 0-1  bottom edge
}

// ─────────────────────────────────────────────────────────────────────────────
// NavigationEngine
// ─────────────────────────────────────────────────────────────────────────────
export class NavigationEngine {
  private detectionHistory: DetectionHistoryItem[] = [];
  private lastInstructionTime = 0;
  private lastInstruction = 'Analyzing...';
  private smoothedScores = new Map<string, number>();
  private readonly smoothingFactor = 0.4;

  // ── Score smoothing ────────────────────────────────────────────────────────
  private smoothScore(className: string, rawScore: number): number {
    const prev = this.smoothedScores.get(className) ?? rawScore;
    const smoothed = prev * (1 - this.smoothingFactor) + rawScore * this.smoothingFactor;
    this.smoothedScores.set(className, smoothed);
    return smoothed;
  }

  // ── Perspective-aware trapezoidal collision check ─────────────────────────
  //
  //  Tests the BOTTOM-CENTRE of each bounding box (where the object touches
  //  the ground), exactly as the Python reference script does.
  //
  //  t = 0  →  far  (top of trapezoid, narrow)
  //  t = 1  →  near (bottom of trapezoid, wide & flat)
  //
  public checkCollision(d: NavigationDetection): boolean {
    if (!d) return false;

    const groundY = Math.min(d.y2, TRAPEZOID.yMax); // Clamp bottom edge to baseline if it's too close
    const groundX = (d.x1 + d.x2) / 2;     // horizontal centre

    if (groundY < TRAPEZOID.yMin) return false;

    const t = (groundY - TRAPEZOID.yMin) / (TRAPEZOID.yMax - TRAPEZOID.yMin);
    const minX = TRAPEZOID.xTopLeft + t * (TRAPEZOID.xBottomLeft - TRAPEZOID.xTopLeft);
    const maxX = TRAPEZOID.xTopRight + t * (TRAPEZOID.xBottomRight - TRAPEZOID.xTopRight);

    return groundX >= minX && groundX <= maxX;
  }

  // Three-tier depth zones inside the trapezoid:
  //   far  — narrow top third near the horizon. Awareness only, no spoken alert.
  //   mid  — middle third. "Caution" warning.
  //   near — wide bottom third. Critical: "Stop" or "Move left/right".
  //
  // The split is on the same `t` parameter used by checkCollision (0 = horizon,
  // 1 = baseline), so it follows the perspective of the trapezoid rather than
  // a flat horizontal cut on the screen.
  public getZoneDepth(d: NavigationDetection): 'far' | 'mid' | 'near' {
    const groundY = d.y2;
    const t = Math.min(1, Math.max(0, (groundY - TRAPEZOID.yMin) / (TRAPEZOID.yMax - TRAPEZOID.yMin)));
    if (t < 1 / 3) return 'far';
    if (t < 2 / 3) return 'mid';
    return 'near';
  }

  // ── Canvas / SVG drawing helpers ──────────────────────────────────────────
  //
  //  getTrapezoidPoints  →  use with HTML Canvas or any pixel-coord renderer
  //  getTrapezoidSVGPoints → use directly with <Polygon points={...} />
  //
  //  KEY FIX: both bottom corners share the SAME Y value (flatBottom) so the
  //  baseline is a perfectly horizontal line — not a floating slanted shape.
  //
  //  Drawing order: top-left → top-right → bottom-right → bottom-left
  //
  public getTrapezoidPoints(
    canvasWidth: number,
    canvasHeight: number,
  ): { x: number; y: number }[] {
    const { yMin, yMax, xTopLeft, xTopRight, xBottomLeft, xBottomRight } = TRAPEZOID;

    // Both bottom corners at EXACTLY the same Y → flat horizontal baseline
    const topY = yMin * canvasHeight;
    const bottomY = yMax * canvasHeight;   // ← single value, no slant

    return [
      { x: xTopLeft * canvasWidth, y: topY },  // far-left   (narrow)
      { x: xTopRight * canvasWidth, y: topY },  // far-right  (narrow)
      { x: xBottomRight * canvasWidth, y: bottomY },  // near-right (wide, flat)
      { x: xBottomLeft * canvasWidth, y: bottomY },  // near-left  (wide, flat)
    ];
  }

  public getTrapezoidSVGPoints(viewWidth: number, viewHeight: number): string {
    return this.getTrapezoidPoints(viewWidth, viewHeight)
      .map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');
  }

  // ── Distance estimation ───────────────────────────────────────────────────
  private getDistance(area: number, objClass: string): 'very close' | 'close' | 'far' {
    const thresholds: Record<string, { close: number; medium: number }> = {
      person: { close: 0.12, medium: 0.05 },
      car: { close: 0.20, medium: 0.08 },
      default: { close: 0.10, medium: 0.04 },
    };
    const t = thresholds[objClass] ?? thresholds['default'];
    if (area > t.close) return 'very close';
    if (area > t.medium) return 'close';
    return 'far';
  }

  // ── Motion analysis ───────────────────────────────────────────────────────
  private analyzeMovement(
    recent: DetectionHistoryItem[],
  ): 'approaching' | 'moving away' | 'stationary' | 'unknown' {
    if (recent.length < 3) return 'unknown';
    const sizes = recent.slice(-3).map(d => d.area);
    if (sizes[2] > sizes[0] * APPROACH_FACTOR) return 'approaching';
    if (sizes[2] < sizes[0] * AWAY_FACTOR) return 'moving away';
    return 'stationary';
  }

  // ── Zone labels ───────────────────────────────────────────────────────────
  // `position` is for descriptive announcements when an object is *off* the path
  // (e.g. "person on your right" — informational, no action needed).
  // `pathDirection` is for *colliding* objects only, and tells the user which
  // way to step. The dead-center zone (0.4-0.6) means stop instead.
  private getZone(centerX: number, centerY: number) {
    let position: string;
    if (centerX < 0.2) position = 'far left';
    else if (centerX < 0.4) position = 'left';
    else if (centerX < 0.6) position = 'center';
    else if (centerX < 0.8) position = 'right';
    else position = 'far right';

    let pathDirection: 'left' | 'right' | 'stop';
    if (centerX < 0.4) pathDirection = 'right';        // obj on left → step right
    else if (centerX > 0.6) pathDirection = 'left';    // obj on right → step left
    else pathDirection = 'stop';                        // dead center → stop

    let vertical: string;
    if (centerY < 0.4) vertical = 'high';
    else if (centerY > 0.7) vertical = 'low';
    else vertical = 'middle';

    return { position, vertical, pathDirection };
  }

  // ── Main instruction generator ────────────────────────────────────────────
  // Speaks ONLY when an object is inside the trapezoid (colliding). Anything
  // detected outside the trapezoid is shown as a bounding box on screen but
  // produces no audio — this matches the user's mental model of "the path is
  // the trapezoid; if nothing is in the path, stay quiet".
  //
  // Depth tier gating:
  //   far  — silence (object is detected but far away; no useful action yet)
  //   mid  — "Caution, <name> approaching."
  //   near — critical: "Stop. <name> ahead." or "Move left/right. <name> on …"
  public generateInstruction(detections: NavigationDetection[]): string | null {
    try {
      const now = Date.now();

      if (!detections || detections.length === 0) return null;

      const colliding = detections.filter(d => this.checkCollision(d));
      if (colliding.length === 0) return null;

      // Pick the highest-priority colliding object. Ranking favours nearer
      // ('near' tier) objects so a critical near hazard never gets out-ranked
      // by a chair sitting in the far/mid zone.
      const tierWeight: Record<'far' | 'mid' | 'near', number> = { far: 1, mid: 3, near: 8 };
      const rank = (d: NavigationDetection) =>
        (OBJECT_PRIORITIES[d.className] ?? 1)
        * this.smoothScore(d.className, d.score)
        * (d.area || 0.01)
        * tierWeight[this.getZoneDepth(d)];

      const primary = colliding.reduce((prev, curr) => rank(curr) > rank(prev) ? curr : prev, colliding[0]);

      const tier = this.getZoneDepth(primary);
      // Far zone: detection only, no spoken alert.
      if (tier === 'far') return null;

      // Per-tier rate limit. Critical (near) alerts can fire ~3× as fast
      // as general alerts so safety messages aren't held back behind a
      // previous "Heads up" still under cooldown.
      const minInterval = tier === 'near' ? MIN_INTERVAL_NEAR : MIN_INTERVAL_GENERAL;
      if (now - this.lastInstructionTime < minInterval) return null;
      this._lastTier = tier; // expose to the screen for haptic decisions

      this.detectionHistory.push({
        class: primary.className,
        area: primary.area,
        centerX: primary.centerX,
      });
      if (this.detectionHistory.length > MAX_HISTORY) this.detectionHistory.shift();

      const zone = this.getZone(primary.centerX ?? 0.5, primary.centerY ?? 0.5);
      const move = this.analyzeMovement(this.detectionHistory);
      const name = (primary.className || 'object').replace(/_/g, ' ');

      let instruction: string;
      if (tier === 'mid') {
        // Mid zone: warning, no forced action yet.
        instruction = move === 'approaching'
          ? `Caution. ${name} approaching.`
          : `Heads up. ${name} ahead.`;
      } else {
        // Near zone: critical, action-first.
        if (zone.pathDirection === 'stop') {
          instruction = `Stop. ${name} ahead.`;
        } else if (zone.pathDirection === 'right') {
          instruction = `Move right. ${name} on left.`;
        } else {
          instruction = `Move left. ${name} on right.`;
        }
      }

      // Suppress exact repeats — but only for non-critical alerts. A
      // repeated "Stop. person ahead." every 400 ms is desired behaviour;
      // a repeated "Heads up." every 400 ms is spammy.
      const repeatWindow = tier === 'near' ? 600 : 3000;
      if (instruction === this.lastInstruction && now - this.lastInstructionTime < repeatWindow) {
        return null;
      }

      return this._emit(instruction, now);
    } catch {
      return null;
    }
  }

  /** The latest tier this engine fired for. Used by the screen to decide
   *  whether to vibrate (near tier = critical → vibrate). */
  public getLastTier(): 'far' | 'mid' | 'near' | null {
    return this._lastTier;
  }
  private _lastTier: 'far' | 'mid' | 'near' | null = null;

  /** Compute the *currently* highest-priority tier of any colliding object
   *  WITHOUT going through the rate-limited instruction pipeline. Used for
   *  continuous haptic feedback while standing still next to an obstacle —
   *  generateInstruction() returns null while it's deduping the same alert,
   *  but we still want to pulse the user's wrist so they know the danger
   *  is still there. Callers should fireHaptic(tier) themselves; this only
   *  reports the tier, the haptic cooldown lives in the screen. */
  public getCurrentPathTier(detections: NavigationDetection[]): 'far' | 'mid' | 'near' | null {
    if (!detections || detections.length === 0) return null;
    let highest: 'far' | 'mid' | 'near' | null = null;
    const rank = { far: 1, mid: 2, near: 3 } as const;
    for (let i = 0; i < detections.length; i++) {
      const d = detections[i];
      if (!this.checkCollision(d)) continue;
      const tier = this.getZoneDepth(d);
      if (!highest || rank[tier] > rank[highest]) {
        highest = tier;
        if (highest === 'near') break; // can't get higher, short-circuit
      }
    }
    return highest;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  private _emit(instruction: string, now: number): string {
    this.lastInstruction = instruction;
    this.lastInstructionTime = now;
    return instruction;
  }

  public reset(): void {
    this.detectionHistory = [];
    this.smoothedScores.clear();
    this.lastInstructionTime = 0;
    this.lastInstruction = 'Analyzing...';
  }
}