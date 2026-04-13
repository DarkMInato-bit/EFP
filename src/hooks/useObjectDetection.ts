import { useMemo, useCallback } from 'react';
import { useSharedValue, Worklets } from 'react-native-worklets-core';
import { useTensorflow } from '../context/TensorflowContext';
import { useResizePlugin } from 'vision-camera-resize-plugin';
import { Platform } from 'react-native';
import { COCO_LABELS } from '../utils/cocoLabels';

// ─── Types ────────────────────────────────────────────────
export interface Detection {
  x1: number;   // normalized 0-1
  y1: number;
  x2: number;
  y2: number;
  score: number;
  classId: number;
  className: string;
  area: number;     // normalized 0-1 (w*h)
  centerX: number;  // normalized 0-1
}

// ─── Constants ────────────────────────────────────────────
const MODEL_INPUT_SIZE = 320;
const NUM_CLASSES = 80;
const NUM_ANCHORS = 2100;  // 320x320 → 2100 anchors

const CONFIDENCE_THRESHOLD = 0.20;
const IOU_THRESHOLD = 0.45;
const MAX_DETECTIONS = 10;

// ─── Worklet-safe NMS ─────────────────────────────────────
function iou(
  ax1: number, ay1: number, ax2: number, ay2: number,
  bx1: number, by1: number, bx2: number, by2: number
): number {
  'worklet';
  const ix1 = ax1 > bx1 ? ax1 : bx1;
  const iy1 = ay1 > by1 ? ay1 : by1;
  const ix2 = ax2 < bx2 ? ax2 : bx2;
  const iy2 = ay2 < by2 ? ay2 : by2;
  const iw = ix2 - ix1;
  const ih = iy2 - iy1;
  if (iw <= 0 || ih <= 0) return 0;
  const inter = iw * ih;
  const aArea = (ax2 - ax1) * (ay2 - ay1);
  const bArea = (bx2 - bx1) * (by2 - by1);
  return inter / (aArea + bArea - inter);
}

function applyNMS(detections: Detection[]): Detection[] {
  'worklet';
  detections.sort((a, b) => b.score - a.score);
  const kept: Detection[] = [];
  const suppressed = new Array(detections.length).fill(false);

  for (let i = 0; i < detections.length; i++) {
    if (suppressed[i]) continue;
    kept.push(detections[i]);
    for (let j = i + 1; j < detections.length; j++) {
      if (suppressed[j]) continue;
      const overlap = iou(
        detections[i].x1, detections[i].y1, detections[i].x2, detections[i].y2,
        detections[j].x1, detections[j].y1, detections[j].x2, detections[j].y2
      );
      if (overlap > IOU_THRESHOLD) suppressed[j] = true;
    }
  }
  return kept;
}

// ─── Hook ─────────────────────────────────────────────────
export function useObjectDetection(
  onDetections?: (detections: Detection[]) => void
) {
  const onDetectionsJS = useMemo(() => {
    return onDetections
      ? Worklets.createRunOnJS(onDetections)
      : undefined;
  }, [onDetections]);

  const { model: actualModel, state: modelState } = useTensorflow();
  const { resize } = useResizePlugin();
  const detectionsShared = useSharedValue<Detection[]>([]);
  const isProcessing = useSharedValue(false);

  const processFrame = useCallback(
    (frame: any) => {
      'worklet';
      if (actualModel == null || isProcessing.value) return;
      isProcessing.value = true;

      try {
        // ── 1. Resize frame → uint8 ──────────────────────────────────────
        const resized = resize(frame, {
          scale: { width: MODEL_INPUT_SIZE, height: MODEL_INPUT_SIZE },
          rotation: Platform.OS === 'android' ? '90deg' : '0deg',
          pixelFormat: 'rgb',
          dataType: 'uint8',
        });

        if (resized == null || resized.length === 0) return;

        // ── 2. Convert uint8 → float32 normalized 0-1 ───────────────────
        const normalized = new Float32Array(resized.length);
        for (let i = 0; i < resized.length; i++) {
          normalized[i] = (resized[i] as number) / 255.0;
        }

        // ── 3. Run inference ─────────────────────────────────────────────
        let outputs: any[];
        try {
          outputs = actualModel.runSync([normalized]);
        } catch (e: any) {
          console.log(`[YOLOv8] runSync failed: ${e.message}`);
          return;
        }

        if (outputs == null || outputs.length === 0) return;

        // ── 4. Parse output: shape [1, 84, 2100] ────────────────────────
        const output = outputs[0];
        const frameIndex = (frame as any).index ?? 0;

        // ── Debug block (every 30 frames) ───────────────────────────────
        if (__DEV__ && frameIndex % 30 === 0) {
          console.log(`[DEBUG] Output length: ${output.length}`);
          console.log(
            `[DEBUG] cx[0]: ${output[0]}, ` +
            `cy[0]: ${output[NUM_ANCHORS]}, ` +
            `w[0]: ${output[2 * NUM_ANCHORS]}, ` +
            `h[0]: ${output[3 * NUM_ANCHORS]}`
          );
          console.log(
            `[DEBUG] normalized[0]: ${normalized[0].toFixed(4)}, ` +
            `normalized[1000]: ${normalized[1000].toFixed(4)}, ` +
            `normalized[50000]: ${normalized[50000].toFixed(4)}`
          );

          let maxScore = 0;
          let maxAnchor = 0;
          let maxClass = 0;
          for (let c = 0; c < NUM_CLASSES; c++) {
            for (let a = 0; a < NUM_ANCHORS; a++) {
              const s = output[(4 + c) * NUM_ANCHORS + a] as number;
              if (s > maxScore) { maxScore = s; maxAnchor = a; maxClass = c; }
            }
          }
          console.log(
            `[DEBUG] Max score: ${maxScore.toFixed(4)} ` +
            `at anchor ${maxAnchor}, class "${COCO_LABELS[maxClass] ?? maxClass}"`
          );
        }

        // ── 5. Decode detections ─────────────────────────────────────────
        const rawDetections: Detection[] = [];

        for (let anchor = 0; anchor < NUM_ANCHORS; anchor++) {
          let bestScore = 0;
          let bestClass = 0;

          for (let c = 0; c < NUM_CLASSES; c++) {
            const s = output[(4 + c) * NUM_ANCHORS + anchor] as number;
            if (s > bestScore) {
              bestScore = s;
              bestClass = c;
            }
          }

          if (bestScore < CONFIDENCE_THRESHOLD) continue;

          const cx = output[0 * NUM_ANCHORS + anchor] as number;
          const cy = output[1 * NUM_ANCHORS + anchor] as number;
          const w = output[2 * NUM_ANCHORS + anchor] as number;
          const h = output[3 * NUM_ANCHORS + anchor] as number;

          if (w <= 0 || h <= 0) continue;

          // ── KEY FIX: coords are already normalized 0-1 ──────────────
          // DO NOT divide by MODEL_INPUT_SIZE — that makes them 320x smaller
          // Just convert center format → corner format
          const x1 = cx - w / 2;
          const y1 = cy - h / 2;
          const x2 = cx + w / 2;
          const y2 = cy + h / 2;

          // Clamp to [0, 1]
          const cx1 = x1 < 0 ? 0 : x1 > 1 ? 1 : x1;
          const cy1 = y1 < 0 ? 0 : y1 > 1 ? 1 : y1;
          const cx2 = x2 < 0 ? 0 : x2 > 1 ? 1 : x2;
          const cy2 = y2 < 0 ? 0 : y2 > 1 ? 1 : y2;

          if (cx2 <= cx1 || cy2 <= cy1) continue;

          const className = COCO_LABELS[bestClass] || `class_${bestClass}`;

          rawDetections.push({
            x1: cx1, y1: cy1, x2: cx2, y2: cy2,
            score: bestScore,
            classId: bestClass,
            className,
            area: w * h,   // normalized area 0-1
            centerX: cx,   // normalized centerX 0-1
          });
        }

        // ── 6. NMS + cap ─────────────────────────────────────────────────
        const afterNMS = applyNMS(rawDetections);
        const finalDetections = afterNMS.slice(0, MAX_DETECTIONS);

        // ── Detection summary (every 10 frames) ──────────────────────────
        if (__DEV__ && frameIndex % 10 === 0) {
          console.log(`[YOLOv8] ${finalDetections.length} detections after NMS`);
          if (finalDetections.length > 0) {
            const top = finalDetections[0];
            console.log(`[YOLOv8] Top: ${top.className} @ ${(top.score * 100).toFixed(1)}%`);
            console.log(`[YOLOv8] Box: x1=${top.x1.toFixed(3)} y1=${top.y1.toFixed(3)} x2=${top.x2.toFixed(3)} y2=${top.y2.toFixed(3)}`);
          }
        }

        detectionsShared.value = finalDetections;
        if (onDetectionsJS) {
          onDetectionsJS(finalDetections);
        }

      } catch (e) {
        console.error('[YOLOv8] Frame processing error:', e);
      } finally {
        isProcessing.value = false;
      }
    },
    [actualModel, resize, detectionsShared, onDetectionsJS]
  );

  return {
    modelState,
    processFrame,
    detectionsShared,
  };
}