import { useMemo, useCallback } from 'react';
import { useSharedValue, Worklets } from 'react-native-worklets-core';
import { useTensorflowModel } from 'react-native-fast-tflite';
import { useResizePlugin } from 'vision-camera-resize-plugin';
import { Platform } from 'react-native';
import { COCO_LABELS } from '../utils/cocoLabels';

// ─── Types ────────────────────────────────────────────────
export interface Detection {
  x1: number;   // normalized 0-1 (after dividing by MODEL_INPUT_SIZE)
  y1: number;
  x2: number;
  y2: number;
  score: number;
  classId: number;
  className: string;
  area: number;
  centerX: number;
}

// ─── Constants ────────────────────────────────────────────
const MODEL_INPUT_SIZE = 640;

// ✅ Lowered from 0.35 → 0.15 based on live YOLO output showing scores ~0.04–0.15
// The model outputs lower-than-expected scores; this threshold captures real detections
const CONFIDENCE_THRESHOLD = 0.15;

const MAX_DETECTIONS = 10;

export function useObjectDetection(
  onDetections?: (detections: Detection[]) => void
) {
  // Wrap JS callback so it's callable from worklet thread
  const onDetectionsJS = useMemo(() => {
    return onDetections
      ? Worklets.createRunOnJS(onDetections)
      : undefined;
  }, [onDetections]);

  // Load TFLite model via require with NNAPI for hardware acceleration
  // This prevents the 600ms UI freeze that was causing the camera lag!
  const delegate = Platform.OS === 'ios' ? 'core-ml' : 'default';

  // 1. Memoize Source to prevent infinite reload loop!
  const source = useMemo(() => (
    Platform.OS === 'android' ? { url: 'yolov10n' } : require('../assets/models/yolov10n.tflite')
  ), []);

  const model = useTensorflowModel(source, delegate);
  const actualModel = model.state === 'loaded' ? model.model : undefined;

  const { resize } = useResizePlugin();
  const detectionsShared = useSharedValue<Detection[]>([]);

  // Guard flag to drop frames gracefully while an inference is already running
  const isProcessing = useSharedValue(false);

  const processFrame = useCallback(
    (frame: any) => {
      'worklet';
      // If model not ready OR we are already crunching a frame, drop this one instantly.
      // This prevents the frame processing queue from building up and slowing down the camera feed!
      if (actualModel == null || isProcessing.value) return;

      isProcessing.value = true;
      try {
        // Resize frame to MODEL_INPUT_SIZE x MODEL_INPUT_SIZE in float32 (0.0–1.0)
        const resized = resize(frame, {
          scale: {
            width: MODEL_INPUT_SIZE,
            height: MODEL_INPUT_SIZE,
          },
          // Android back camera sensors are natively rotated 90deg landscape. 
          // We must rotate the buffer so YOLO doesn't see people sideways!
          rotation: Platform.OS === 'android' ? '90deg' : '0deg',
          pixelFormat: 'bgr', // OpenCV uses BGR natively, aligning with Python script
          dataType: 'float32',
        });

        if (resized == null || resized.length === 0) {
          console.log("[YOLO] Resize failed - null or empty buffer!");
          return;
        }

        const start = Date.now();
        let outputs: any[];
        try {
          outputs = actualModel.runSync([resized]);
        } catch (runError: any) {
          console.log(`[YOLO_CRASH] TFLite runSync failed: ${runError.message}`);
          return;
        }
        const end = Date.now();

        if (outputs == null || outputs.length === 0) {
          console.log("[YOLO] Model returned no outputs!");
          return;
        }

        const output = outputs[0];
        if (output == null) {
          console.log("[YOLO] Model output[0] is null!");
          return;
        }

        // Debug logging every 10 frames
        const frameIndex = (frame as any).index ?? 0;
        if (frameIndex % 10 === 0) {
          console.log(`[YOLO] Inference: ${end - start}ms | Output len: ${output.length}`);

          if (!(output instanceof BigInt64Array || output instanceof BigUint64Array)) {
            const preview = Array.from(output.slice(0, 6)) as number[];
            console.log(`[YOLO] First box raw: ${preview.map(v => v.toFixed(4)).join(', ')}`);
          }
        }

        // ── Parse output: shape (300, 6) ─────────────────────────
        // Each row: [x1, y1, x2, y2, confidence, class_id]
        // Coordinates are in pixel space (0–640) — confirmed from live logs
        const numDetections = output.length / 6;
        const results: Detection[] = [];

        for (let i = 0; i < numDetections; i++) {
          const offset = i * 6;
          const score = output[offset + 4] as number;

          if (score < CONFIDENCE_THRESHOLD) continue;

          const x1Raw = output[offset] as number;
          const y1Raw = output[offset + 1] as number;
          const x2Raw = output[offset + 2] as number;
          const y2Raw = output[offset + 3] as number;

          // Validate box makes sense (skip degenerate boxes)
          if (x1Raw < 0 || y1Raw < 0 || x2Raw <= x1Raw || y2Raw <= y1Raw) continue;

          const classId = Math.round(output[offset + 5] as number);
          const className = COCO_LABELS[classId] || `class_${classId}`;

          const area = (x2Raw - x1Raw) * (y2Raw - y1Raw);
          const centerX = (x1Raw + x2Raw) / 2;

          // ✅ Normalize coordinates to 0-1 by dividing by model input size
          // Confirmed from logs: coords are in pixel space (e.g. 1.5, 3.1, 638.5, 635.3)
          results.push({
            x1: x1Raw / MODEL_INPUT_SIZE,
            y1: y1Raw / MODEL_INPUT_SIZE,
            x2: x2Raw / MODEL_INPUT_SIZE,
            y2: y2Raw / MODEL_INPUT_SIZE,
            score,
            classId,
            className,
            area,
            centerX
          });
        }

        // Sort by confidence, keep top N
        results.sort((a, b) => b.score - a.score);
        const finalDetections = results.slice(0, MAX_DETECTIONS);

        detectionsShared.value = finalDetections;

        if (onDetectionsJS) {
          onDetectionsJS(finalDetections);
        }

      } catch (e) {
        console.error('[YOLO] Frame processing error:', e);
      } finally {
        // Unlock to grab the newest available frame
        isProcessing.value = false;
      }
    },
    [actualModel, resize, detectionsShared, onDetectionsJS]
  );

  return {
    modelState: model.state,
    processFrame,
    detectionsShared,
  };
}