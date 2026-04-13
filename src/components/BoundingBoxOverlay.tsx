import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Detection } from '../hooks/useObjectDetection';
import { COCO_LABELS, getBoxColor } from '../utils/cocoLabels';

// Adjust this to control how much padding around each box
const PADDING = 0.015;

interface BoundingBoxOverlayProps {
  detections: Detection[];
}

const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({ detections }) => {
  if (!detections || detections.length === 0) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {detections.map((det, index) => {
        const color = getBoxColor(det.classId);
        const label = COCO_LABELS[det.classId] || `Class ${det.classId}`;
        const confidence = Math.round(det.score * 100);

        // Expand box by PADDING in all directions, clamped to [0, 1]
        const paddedX1 = Math.max(0, det.x1 - PADDING);
        const paddedY1 = Math.max(0, det.y1 - PADDING);
        const paddedX2 = Math.min(1, det.x2 + PADDING);
        const paddedY2 = Math.min(1, det.y2 + PADDING);

        const leftPct = `${(paddedX1 * 100).toFixed(2)}%`;
        const topPct = `${(paddedY1 * 100).toFixed(2)}%`;
        const widthPct = `${((paddedX2 - paddedX1) * 100).toFixed(2)}%`;
        const heightPct = `${((paddedY2 - paddedY1) * 100).toFixed(2)}%`;

        return (
          <View
            key={`det-${index}-${det.classId}`}
            style={[
              styles.box,
              {
                left: leftPct as any,
                top: topPct as any,
                width: widthPct as any,
                height: heightPct as any,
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