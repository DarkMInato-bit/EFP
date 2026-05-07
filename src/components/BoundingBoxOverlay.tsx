import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polygon, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Detection } from '../hooks/useObjectDetection';
import { COCO_LABELS, getBoxColor } from '../utils/cocoLabels';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Trapezoid coordinates (Normalized 0-1) based on the user's Python script
// Narrower at top (horizon), wider at bottom (near feet)
const TRAPEZOID = {
  p1: { x: 0.38, y: 0.35 }, // Top Left (Far ahead)
  p2: { x: 0.62, y: 0.35 }, // Top Right
  p3: { x: 1.00, y: 1.00 }, // Bottom Right (Absolute Bottom Edge)
  p4: { x: 0.00, y: 1.00 }, // Bottom Left
};

interface BoundingBoxOverlayProps {
  detections: Detection[];
}

const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({ detections }) => {
  if (!detections) return null;

  // Helper to check if a point is inside the trapezoid
  const isInsideTrapezoid = (x: number, y: number) => {
    if (y < TRAPEZOID.p1.y || y > TRAPEZOID.p3.y) return false;

    // Linear interpolation for X bounds at a given Y
    const t = (y - TRAPEZOID.p1.y) / (TRAPEZOID.p3.y - TRAPEZOID.p1.y);
    const minX = TRAPEZOID.p1.x + t * (TRAPEZOID.p4.x - TRAPEZOID.p1.x);
    const maxX = TRAPEZOID.p2.x + t * (TRAPEZOID.p3.x - TRAPEZOID.p2.x);

    return x >= minX && x <= maxX;
  };

  const hasCollision = useMemo(() => {
    return (detections || []).some(d => {
      if (!d) return false;
      // STRICT COLLISION: Only check the bottom-center point (contact with floor)
      const centerX = (d.x1 + d.x2) / 2;
      return isInsideTrapezoid(centerX, d.y2);
    });
  }, [detections]);

  const renderSafetyPath = () => {
    const p1 = `${TRAPEZOID.p1.x * 100},${TRAPEZOID.p1.y * 100}`;
    const p2 = `${TRAPEZOID.p2.x * 100},${TRAPEZOID.p2.y * 100}`;
    const p3 = `${TRAPEZOID.p3.x * 100},${TRAPEZOID.p3.y * 100}`;
    const p4 = `${TRAPEZOID.p4.x * 100},${TRAPEZOID.p4.y * 100}`;
    const points = `${p1} ${p2} ${p3} ${p4}`;

    return (
      <View style={StyleSheet.absoluteFill}>
        <Svg height="100%" width="100%" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="pathGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={hasCollision ? '#FF3B30' : '#34C759'} stopOpacity="0.1" />
              <Stop offset="1" stopColor={hasCollision ? '#FF3B30' : '#34C759'} stopOpacity="0.4" />
            </LinearGradient>
          </Defs>
          <Polygon
            points={points}
            fill="url(#pathGradient)"
            stroke={hasCollision ? '#FF3B30' : '#34C759'}
            strokeWidth="0.5"
            strokeDasharray="2,1"
          />
        </Svg>

        {/* Collision Label */}
        <View style={[
          styles.zoneLabel,
          {
            top: `${(TRAPEZOID.p1.y * 100) - 5}%`,
            backgroundColor: hasCollision ? '#FF3B30' : 'rgba(52, 199, 89, 0.8)'
          }
        ]}>
          <Text style={styles.zoneLabelText}>{hasCollision ? 'OBSTACLE DETECTED' : 'SAFE PATH'}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {renderSafetyPath()}

      {(detections || []).map((det, index) => {
        if (!det) return null;
        const color = getBoxColor(det.classId);
        const label = COCO_LABELS[det.classId] || 'Object';
        const confidence = Math.round((det.score || 0) * 100);

        const left = `${(det.x1 * 100).toFixed(1)}%`;
        const top = `${(det.y1 * 100).toFixed(1)}%`;
        const width = `${((det.x2 - det.x1) * 100).toFixed(1)}%`;
        const height = `${((det.y2 - det.y1) * 100).toFixed(1)}%`;

        return (
          <View
            key={`det-${index}`}
            style={[styles.box, {
              left: left as any,
              top: top as any,
              width: width as any,
              height: height as any,
              borderColor: color
            }]}
          >
            <View style={[styles.labelContainer, { backgroundColor: color }]}>
              <Text style={styles.labelText}>{label} {confidence}%</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  zoneLabel: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    zIndex: 10,
    elevation: 5,
  },
  zoneLabelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  box: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 8,
  },
  labelContainer: {
    position: 'absolute',
    top: -24,
    left: -2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default React.memo(BoundingBoxOverlay);