import { useMemo, useCallback } from 'react';
import { useSharedValue, Worklets } from 'react-native-worklets-core';
import { useTensorflow } from '../context/TensorflowContext';
import { useResizePlugin } from 'vision-camera-resize-plugin';
import { Platform } from 'react-native';
import { COCO_LABELS } from '../utils/cocoLabels';

export interface Detection {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  score: number;
  classId: number;
  className: string;
  area: number;
  centerX: number;
  centerY: number;
}
const MODEL_INPUT_SIZE = 320;
const NUM_CLASSES = 80;
const NUM_ANCHORS = 2100;

const CONFIDENCE_THRESHOLD = 0.45;   
const IOU_THRESHOLD = 0.45;
const MAX_DETECTIONS = 10;          
const FRAME_SKIP = 3;                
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

  for (let i = 0; i < detections.length; i++) {
    const d = detections[i];
    let suppressed = false;

    for (let k = 0; k < kept.length; k++) {
      const overlap = iou(
        d.x1, d.y1, d.x2, d.y2,
        kept[k].x1, kept[k].y1, kept[k].x2, kept[k].y2
      );
      if (overlap > IOU_THRESHOLD) {
        suppressed = true;
        break; 
      }
    }

    if (!suppressed) {
      kept.push(d);
      if (kept.length >= MAX_DETECTIONS) break; // early exit
    }
  }

  return kept;
}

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
  const frameCount = useSharedValue(0);

  // Pre-calculate rotation on JS thread to avoid using Platform in worklet
  const rotation = useMemo(() => (Platform.OS === 'android' ? '90deg' : '0deg'), []);

  const processFrame = useCallback(
    (frame: any) => {
      'worklet';
      if (actualModel == null || isProcessing.value) return;

      frameCount.value += 1;
      if (frameCount.value % FRAME_SKIP !== 0) return;

      isProcessing.value = true;

      try {
        const resized = resize(frame, {
          scale: { width: MODEL_INPUT_SIZE, height: MODEL_INPUT_SIZE },
          rotation: rotation as any, // Use captured constant
          pixelFormat: 'rgb',
          dataType: 'float32',  
        });

        if (resized == null || resized.length === 0) return;
        const normalized = resized as Float32Array;
        const needsDivide = normalized[0] > 1.0; // heuristic: uint8 range
        if (needsDivide) {
          for (let i = 0; i < normalized.length; i++) {
            normalized[i] = normalized[i] / 255.0;
          }
        }
        let outputs: any[];
        try {
          outputs = actualModel.runSync([normalized]);
        } catch {
          return;
        }

        if (outputs == null || outputs.length === 0) return;

        const output = outputs[0];

        const rawDetections: Detection[] = [];
        const classOffset = 4 * NUM_ANCHORS;

        for (let anchor = 0; anchor < NUM_ANCHORS; anchor++) {
          let bestScore = 0;
          let bestClass = 0;

          for (let c = 0; c < NUM_CLASSES; c++) {
            const s = output[classOffset + c * NUM_ANCHORS + anchor] as number;
            if (s > bestScore) {
              bestScore = s;
              bestClass = c;
            }
          }
          if (bestScore < CONFIDENCE_THRESHOLD) continue;
          const cx = (output[anchor] as number) || 0;
          const cy = (output[NUM_ANCHORS + anchor] as number) || 0;
          const w  = (output[2 * NUM_ANCHORS + anchor] as number) || 0;
          const h  = (output[3 * NUM_ANCHORS + anchor] as number) || 0;

          if (w <= 0 || h <= 0) continue;

          const hw = w / 2;
          const hh = h / 2;
          const cx1 = Math.max(0, cx - hw);
          const cy1 = Math.max(0, cy - hh);
          const cx2 = Math.min(1, cx + hw);
          const cy2 = Math.min(1, cy + hh);

          if (cx2 <= cx1 || cy2 <= cy1) continue;

          rawDetections.push({
            x1: cx1, y1: cy1, x2: cx2, y2: cy2,
            score: bestScore,
            classId: bestClass,
            className: COCO_LABELS[bestClass] || 'unknown',
            area: w * h,
            centerX: cx,
            centerY: cy,
          });
        }
        const finalDetections = applyNMS(rawDetections);

        detectionsShared.value = finalDetections;
        if (onDetectionsJS && finalDetections.length > 0) {
          onDetectionsJS(finalDetections);
        }

      } catch {
      } finally {
        isProcessing.value = false;
      }
    },
    [actualModel, resize, detectionsShared, onDetectionsJS, frameCount]
  );

  return {
    modelState,
    processFrame,
    detectionsShared,
  };
}