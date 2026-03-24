import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Detection } from '../hooks/useObjectDetection';
import { COCO_LABELS, getBoxColor } from '../utils/cocoLabels';

interface BoundingBoxOverlayProps {
  detections: Detection[];
  // Model input dimensions (coordinates are in this space)
  modelWidth?: number;
  modelHeight?: number;
}

/**
 * Renders bounding boxes over the camera preview.
 * Transforms model coordinates (0-640) to screen percentages.
 */
const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({
  detections,
  modelWidth = 640,
  modelHeight = 640,
}) => {
  if (!detections || detections.length === 0) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {detections.map((det, index) => {
        const color = getBoxColor(det.classId);
        const label = COCO_LABELS[det.classId] || `Class ${det.classId}`;
        const confidence = Math.round(det.score * 100);

        // Convert model coordinates to percentage-based positioning
        // Determine if it's center format [cx, cy, w, h] or corner format [x1, y1, x2, y2]
        // Heuristic: If x2 < x1 or y2 < y1, it's likely center format (where x2/y2 are width/height)
        const isCenterFormat = det.x2 < det.x1 || det.y2 < det.y1;

        let x1 = det.x1;
        let y1 = det.y1;
        let x2 = det.x2;
        let y2 = det.y2;

        if (isCenterFormat) {
          x1 = det.x1 - det.x2 / 2;
          y1 = det.y1 - det.y2 / 2;
          x2 = det.x1 + det.x2 / 2;
          y2 = det.y1 + det.y2 / 2;
        }

        // Check if coordinates are normalized (0-1) or in pixel space (e.g. 0-640)
        const isNormalized = x1 <= 1 && y1 <= 1 && x2 <= 1 && y2 <= 1;

        let left, top, width, height;

        if (isNormalized) {
          left = `${x1 * 100}%`;
          top = `${y1 * 100}%`;
          width = `${(x2 - x1) * 100}%`;
          height = `${(y2 - y1) * 100}%`;
        } else {
          left = `${(x1 / modelWidth) * 100}%`;
          top = `${(y1 / modelHeight) * 100}%`;
          width = `${((x2 - x1) / modelWidth) * 100}%`;
          height = `${((y2 - y1) / modelHeight) * 100}%`;
        }

        return (
          <View
            key={`det-${index}`}
            style={[
              styles.box,
              {
                left: left as any,
                top: top as any,
                width: width as any,
                height: height as any,
                borderColor: color,
              },
            ]}
          >
            <View style={[styles.labelContainer, { backgroundColor: color }]}>
              <Text style={styles.labelText} numberOfLines={1}>
                {label} {confidence}%
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    borderWidth: 2.5,
    borderRadius: 4,
  },
  labelContainer: {
    position: 'absolute',
    top: -22,
    left: -1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default React.memo(BoundingBoxOverlay);
