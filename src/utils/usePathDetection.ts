/**
 * usePathDetection.ts
 *
 * React Native hook that replicates the Python sidewalk-navigation pipeline:
 *   1. Perspective warp  (bird's-eye view of the trapezoidal ROI)
 *   2. HSV colour mask   (isolate the walkable surface)
 *   3. Histogram         (find initial left / right lane bases)
 *   4. Sliding windows   (track lane centres up the frame)
 *   5. Direction voting  (L / S / R / No-Path counters)
 *   6. Obstacle collision (reuses the trapezoid from BoundingBoxOverlay)
 *
 * All heavy pixel work is done via expo-gl / raw Uint8Array maths so it runs
 * fully on-device without a Python server.
 *
 * Dependencies
 * ────────────
 *   expo-camera          – live frame callbacks
 *   expo-gl              (optional, for GPU-accelerated warp)
 *   react-native-vision-camera + frame processors  ← recommended path
 *
 * Because frame-processor APIs vary by project setup this hook exposes a
 * `processFrame(pixels, width, height)` function you call from whichever
 * camera callback you already use.  `pixels` is a Uint8Array of RGBA data
 * (standard output of every RN camera frame processor).
 */

import { useRef, useState, useCallback } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type Direction = 'Go Left' | 'Go Straight' | 'Go Right' | 'No Path Found' | 'Determining Path';

export interface PathDetectionResult {
    /** Current navigation instruction */
    direction: Direction;
    /** Obstacle detected inside the forward zone */
    obstacleInZone: boolean;
    /** Normalised (0-1) x positions of detected right-lane centres (for debug overlay) */
    rightLaneCentres: number[];
    /** Normalised (0-1) x positions of detected left-lane centres (for debug overlay) */
    leftLaneCentres: number[];
}

export interface Detection {
    x1: number; // normalised 0-1
    y1: number;
    x2: number;
    y2: number;
    classId: number;
    score: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants  (mirror the Python script exactly)
// ─────────────────────────────────────────────────────────────────────────────

/** Frame dimensions the Python script was calibrated for */
const FRAME_W = 640;
const FRAME_H = 480;

/**
 * Perspective-warp source quadrilateral (pixel coords, 640×480).
 * Order: TL, BL, TR, BR  — same as Python pts1.
 */
const WARP_SRC = {
    tl: { x: 160, y: 280 },
    bl: { x: 70, y: 472 },
    tr: { x: 460, y: 280 },
    br: { x: 570, y: 472 },
};

/**
 * HSV thresholds for the walkable-surface colour.
 * Python used OpenCV HSV  (H: 0-179, S: 0-255, V: 0-255).
 * We keep the same scale here and convert internally.
 */
const HSV_LOWER = { h: 15, s: 50, v: 50 };
const HSV_UPPER = { h: 114, s: 141, v: 141 };

/** Sliding window height in pixels (Python used 40 px steps on 480 px frames) */
const WINDOW_H = 40;

/** Half-width of each sliding window (Python used ±50 px) */
const WINDOW_HALF_W = 50;

/**
 * Histogram midpoint that separates left from right lane (normalised 0-1).
 * In the Python script: midpoint = 640/2 = 320 px.
 */
const HISTOGRAM_MID = 0.5;

/**
 * X-thresholds (normalised 0-1) that classify right-lane centre position.
 * Python: avg_rx < 180 → Left,  180-460 → Straight,  > 460 → Right.
 */
const THRESH_LEFT = 180 / FRAME_W;   // ≈ 0.281
const THRESH_RIGHT = 460 / FRAME_W;   // ≈ 0.719

/** Votes needed before a direction is announced (Python: 150) */
const THRESHOLD_COUNTER = 150;

/** Votes needed before "No Path Found" (Python: threshold_counter * 2) */
const NO_PATH_COUNTER = THRESHOLD_COUNTER * 2;

/**
 * Forward-zone trapezoid for obstacle collision — normalised 0-1.
 * Matches TRAPEZOID in BoundingBoxOverlay.tsx so the red zone is identical.
 */
const TRAP = {
    p1: { x: 0.38, y: 0.35 }, // Top-left
    p2: { x: 0.62, y: 0.35 }, // Top-right
    p3: { x: 1.00, y: 1.00 }, // Bottom-right
    p4: { x: 0.00, y: 1.00 }, // Bottom-left
};

// ─────────────────────────────────────────────────────────────────────────────
// Pure maths helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Convert a single RGB triplet to OpenCV-style HSV (H: 0-179, S/V: 0-255). */
function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const diff = max - min;

    let h = 0;
    if (diff !== 0) {
        if (max === rn) h = 60 * (((gn - bn) / diff) % 6);
        else if (max === gn) h = 60 * ((bn - rn) / diff + 2);
        else h = 60 * ((rn - gn) / diff + 4);
        if (h < 0) h += 360;
    }

    // OpenCV: H is 0-179 (degrees / 2)
    const hCV = Math.round(h / 2);
    const s = max === 0 ? 0 : Math.round((diff / max) * 255);
    const v = Math.round(max * 255);
    return { h: hCV, s, v };
}

/** Returns true when the HSV pixel falls within the path colour range. */
function inRange(h: number, s: number, v: number): boolean {
    return (
        h >= HSV_LOWER.h && h <= HSV_UPPER.h &&
        s >= HSV_LOWER.s && s <= HSV_UPPER.s &&
        v >= HSV_LOWER.v && v <= HSV_UPPER.v
    );
}

/**
 * Bilinear sample of an RGBA Uint8Array at sub-pixel (sx, sy).
 * Returns [r, g, b].
 */
function sampleBilinear(
    pixels: Uint8Array,
    w: number,
    h: number,
    sx: number,
    sy: number,
): [number, number, number] {
    const x0 = Math.floor(sx), y0 = Math.floor(sy);
    const x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1);
    const fx = sx - x0, fy = sy - y0;

    const idx = (x: number, y: number) => (y * w + x) * 4;
    const i00 = idx(x0, y0), i10 = idx(x1, y0);
    const i01 = idx(x0, y1), i11 = idx(x1, y1);

    const r = pixels[i00] * (1 - fx) * (1 - fy) + pixels[i10] * fx * (1 - fy)
        + pixels[i01] * (1 - fx) * fy + pixels[i11] * fx * fy;
    const g = pixels[i00 + 1] * (1 - fx) * (1 - fy) + pixels[i10 + 1] * fx * (1 - fy)
        + pixels[i01 + 1] * (1 - fx) * fy + pixels[i11 + 1] * fx * fy;
    const b = pixels[i00 + 2] * (1 - fx) * (1 - fy) + pixels[i10 + 2] * fx * (1 - fy)
        + pixels[i01 + 2] * (1 - fx) * fy + pixels[i11 + 2] * fx * fy;

    return [r, g, b];
}

// ─────────────────────────────────────────────────────────────────────────────
// Perspective warp  (CPU implementation of getPerspectiveTransform + warpPerspective)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Solve a 3×3 homography from four point correspondences.
 * Uses Gaussian elimination on the standard 8-equation linear system.
 * Returns [h00..h22] row-major.
 */
function computeHomography(
    src: [number, number][],   // [tl, bl, tr, br]
    dst: [number, number][],
): Float64Array {
    // Build 8×8 matrix A and vector b for h coefficients
    const A: number[][] = [];
    const bv: number[] = [];

    for (let i = 0; i < 4; i++) {
        const [sx, sy] = src[i];
        const [dx, dy] = dst[i];

        A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
        bv.push(dx);
        A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
        bv.push(dy);
    }

    // Gaussian elimination
    const n = 8;
    for (let col = 0; col < n; col++) {
        // Pivot
        let maxRow = col;
        for (let row = col + 1; row < n; row++) {
            if (Math.abs(A[row][col]) > Math.abs(A[maxRow][col])) maxRow = row;
        }
        [A[col], A[maxRow]] = [A[maxRow], A[col]];
        [bv[col], bv[maxRow]] = [bv[maxRow], bv[col]];

        for (let row = col + 1; row < n; row++) {
            const factor = A[row][col] / A[col][col];
            for (let k = col; k < n; k++) A[row][k] -= factor * A[col][k];
            bv[row] -= factor * bv[col];
        }
    }

    // Back-substitution
    const h = new Float64Array(9);
    for (let i = n - 1; i >= 0; i--) {
        let sum = bv[i];
        for (let j = i + 1; j < n; j++) sum -= A[i][j] * h[j];
        h[i] = sum / A[i][i];
    }
    h[8] = 1;
    return h;
}

/**
 * Apply a 3×3 homography (inverse-map) to produce a warped image.
 * `outW` × `outH` is the destination size.
 * Returns a binary mask (0 or 255) where the path colour was detected.
 */
function warpAndMask(
    pixels: Uint8Array,
    inW: number,
    inH: number,
    H: Float64Array,        // forward homography (src → dst); we invert per pixel
    outW: number,
    outH: number,
): Uint8Array {
    // Invert homography for inverse-mapping
    // Adjugate / det of 3×3
    const [h0, h1, h2, h3, h4, h5, h6, h7, h8] = Array.from(H);
    const det = h0 * (h4 * h8 - h5 * h7) - h1 * (h3 * h8 - h5 * h6) + h2 * (h3 * h7 - h4 * h6);
    const inv = new Float64Array([
        (h4 * h8 - h5 * h7) / det, (h2 * h7 - h1 * h8) / det, (h1 * h5 - h2 * h4) / det,
        (h5 * h6 - h3 * h8) / det, (h0 * h8 - h2 * h6) / det, (h2 * h3 - h0 * h5) / det,
        (h3 * h7 - h4 * h6) / det, (h1 * h6 - h0 * h7) / det, (h0 * h4 - h1 * h3) / det,
    ]);

    const mask = new Uint8Array(outW * outH);

    for (let dy = 0; dy < outH; dy++) {
        for (let dx = 0; dx < outW; dx++) {
            // Map destination pixel back to source
            const denom = inv[6] * dx + inv[7] * dy + inv[8];
            const sx = (inv[0] * dx + inv[1] * dy + inv[2]) / denom;
            const sy = (inv[3] * dx + inv[4] * dy + inv[5]) / denom;

            if (sx < 0 || sy < 0 || sx >= inW || sy >= inH) continue;

            const [r, g, b] = sampleBilinear(pixels, inW, inH, sx, sy);
            const { h, s, v } = rgbToHsv(r, g, b);
            mask[dy * outW + dx] = inRange(h, s, v) ? 255 : 0;
        }
    }
    return mask;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sliding-window lane detection
// ─────────────────────────────────────────────────────────────────────────────

interface LaneResult {
    leftCentres: number[];   // x pixel positions
    rightCentres: number[];
}

function slidingWindows(mask: Uint8Array, w: number, h: number): LaneResult {
    // Histogram on bottom half
    const histogram = new Float64Array(w);
    for (let y = h >> 1; y < h; y++) {
        for (let x = 0; x < w; x++) {
            histogram[x] += mask[y * w + x];
        }
    }

    const mid = Math.floor(w * HISTOGRAM_MID);
    let leftBase = 0, leftMax = -1;
    let rightBase = mid, rightMax = -1;

    for (let x = 0; x < mid; x++) {
        if (histogram[x] > leftMax) { leftMax = histogram[x]; leftBase = x; }
    }
    for (let x = mid; x < w; x++) {
        if (histogram[x] > rightMax) { rightMax = histogram[x]; rightBase = x; }
    }

    const leftCentres: number[] = [];
    const rightCentres: number[] = [];

    for (let y = h; y > 0; y -= WINDOW_H) {
        const yTop = Math.max(0, y - WINDOW_H);

        // ── Left window ──────────────────────────────────────────────
        const lxMin = Math.max(0, leftBase - WINDOW_HALF_W);
        const lxMax = Math.min(w, leftBase + WINDOW_HALF_W);
        let lm00 = 0, lm10 = 0, lm01 = 0;
        for (let wy = yTop; wy < y; wy++) {
            for (let wx = lxMin; wx < lxMax; wx++) {
                const px = mask[wy * w + wx];
                if (px > 0) { lm00 += px; lm10 += wx * px; lm01 += wy * px; }
            }
        }
        if (lm00 > 0) {
            const cx = Math.round(lm10 / lm00);
            leftCentres.push(cx);
            leftBase = cx;
        }

        // ── Right window ─────────────────────────────────────────────
        const rxMin = Math.max(0, rightBase - WINDOW_HALF_W);
        const rxMax = Math.min(w, rightBase + WINDOW_HALF_W);
        let rm00 = 0, rm10 = 0;
        for (let wy = yTop; wy < y; wy++) {
            for (let wx = rxMin; wx < rxMax; wx++) {
                const px = mask[wy * w + wx];
                if (px > 0) { rm00 += px; rm10 += wx * px; }
            }
        }
        if (rm00 > 0) {
            const cx = Math.round(rm10 / rm00);
            rightCentres.push(cx);
            rightBase = cx;
        }
    }

    return { leftCentres, rightCentres };
}

// ─────────────────────────────────────────────────────────────────────────────
// Trapezoid collision  (mirrors isInsideTrapezoid in BoundingBoxOverlay.tsx)
// ─────────────────────────────────────────────────────────────────────────────

function isInsideTrapezoid(normX: number, normY: number): boolean {
    if (normY < TRAP.p1.y || normY > TRAP.p3.y) return false;
    const t = (normY - TRAP.p1.y) / (TRAP.p3.y - TRAP.p1.y);
    const minX = TRAP.p1.x + t * (TRAP.p4.x - TRAP.p1.x);
    const maxX = TRAP.p2.x + t * (TRAP.p3.x - TRAP.p2.x);
    return normX >= minX && normX <= maxX;
}

function checkObstacleCollision(detections: Detection[]): boolean {
    return detections.some(d => {
        const centerX = (d.x1 + d.x2) / 2;
        return isInsideTrapezoid(centerX, d.y2);   // bottom-centre foot point
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// The hook
// ─────────────────────────────────────────────────────────────────────────────

/**
 * usePathDetection
 *
 * Call `processFrame(pixels, width, height, detections)` each camera frame.
 * The hook returns the latest `PathDetectionResult` as reactive state, and
 * also accepts an optional `onDirectionChange` callback for playing sounds.
 *
 * @example
 * ```tsx
 * const { result, processFrame } = usePathDetection({
 *   onDirectionChange: (dir) => playSound(dir),
 * });
 *
 * // Inside your camera frame callback:
 * processFrame(rgbaPixels, frameWidth, frameHeight, yoloDetections);
 * ```
 */
export function usePathDetection(options?: {
    onDirectionChange?: (direction: Direction) => void;
}) {
    const { onDirectionChange } = options ?? {};

    // ── Persistent counters (refs so they survive re-renders without triggering them)
    const L_counter = useRef(0);
    const R_counter = useRef(0);
    const S_counter = useRef(0);
    const N_counter = useRef(0);
    const currentText = useRef<Direction>('Determining Path');

    // ── Pre-computed homography (computed once on first frame) ────────────────
    const homography = useRef<Float64Array | null>(null);

    const [result, setResult] = useState<PathDetectionResult>({
        direction: 'Determining Path',
        obstacleInZone: false,
        rightLaneCentres: [],
        leftLaneCentres: [],
    });

    /**
     * Main entry point — call once per camera frame.
     *
     * @param pixels  RGBA Uint8Array from the camera (length = width * height * 4)
     * @param width   Frame pixel width
     * @param height  Frame pixel height
     * @param detections  YOLO bounding boxes (normalised 0-1 coords)
     */
    const processFrame = useCallback(
        (
            pixels: Uint8Array,
            width: number,
            height: number,
            detections: Detection[] = [],
        ) => {
            // ── 1. Build homography once ─────────────────────────────────────────
            if (!homography.current) {
                // Scale source points to match the incoming frame size
                const scaleX = width / FRAME_W;
                const scaleY = height / FRAME_H;

                const srcPts: [number, number][] = [
                    [WARP_SRC.tl.x * scaleX, WARP_SRC.tl.y * scaleY],
                    [WARP_SRC.bl.x * scaleX, WARP_SRC.bl.y * scaleY],
                    [WARP_SRC.tr.x * scaleX, WARP_SRC.tr.y * scaleY],
                    [WARP_SRC.br.x * scaleX, WARP_SRC.br.y * scaleY],
                ];
                const dstPts: [number, number][] = [
                    [0, 0],
                    [0, height],
                    [width, 0],
                    [width, height],
                ];
                homography.current = computeHomography(srcPts, dstPts);
            }

            // ── 2. Perspective warp + HSV mask ───────────────────────────────────
            const mask = warpAndMask(pixels, width, height, homography.current, width, height);

            // ── 3. Sliding windows ───────────────────────────────────────────────
            const { leftCentres, rightCentres } = slidingWindows(mask, width, height);

            // ── 4. Direction voting ──────────────────────────────────────────────
            const avgRx = rightCentres.length > 0
                ? rightCentres.reduce((a, b) => a + b, 0) / rightCentres.length
                : 0;

            // Normalise to 0-1 range using the *original* FRAME_W thresholds
            // (the warp maps to the same logical width)
            const normRx = avgRx / width;

            if (avgRx === 0 || isNaN(avgRx)) {
                N_counter.current++;
            } else if (normRx < THRESH_LEFT) {
                L_counter.current++;
            } else if (normRx <= THRESH_RIGHT) {
                S_counter.current++;
            } else {
                R_counter.current++;
            }

            // ── 5. Announce direction when a counter crosses the threshold ────────
            const announce = (dir: Direction) => {
                if (currentText.current !== dir) {
                    currentText.current = dir;
                    onDirectionChange?.(dir);
                }
                L_counter.current = R_counter.current = S_counter.current = N_counter.current = 0;
            };

            if (L_counter.current > THRESHOLD_COUNTER) announce('Go Left');
            else if (R_counter.current > THRESHOLD_COUNTER) announce('Go Right');
            else if (S_counter.current > THRESHOLD_COUNTER) announce('Go Straight');
            else if (N_counter.current > NO_PATH_COUNTER) {
                announce('No Path Found');
            }

            // ── 6. Obstacle collision ────────────────────────────────────────────
            const obstacleInZone = checkObstacleCollision(detections);

            // ── 7. Push new state ────────────────────────────────────────────────
            setResult({
                direction: currentText.current,
                obstacleInZone,
                rightLaneCentres: rightCentres.map(x => x / width),
                leftLaneCentres: leftCentres.map(x => x / width),
            });
        },
        [onDirectionChange],
    );

    return { result, processFrame };
}