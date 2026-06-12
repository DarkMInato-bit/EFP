import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polygon, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Detection } from '../hooks/useObjectDetection';
import { COCO_LABELS, getBoxColor } from '../utils/cocoLabels';
import { TRAPEZOID as ENGINE_TRAPEZOID } from '../utils/NavigationEngine';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Trapezoid coords MUST match what NavigationEngine.checkCollision() uses,
// otherwise the user sees a red zone on screen but the engine thinks the
// path is somewhere else → "obstacle detected" shows but no direction is
// spoken. Re-deriving here from the single source of truth in NavigationEngine.
const TRAPEZOID = {
  p1: { x: ENGINE_TRAPEZOID.xTopLeft,     y: ENGINE_TRAPEZOID.yMin }, // far-left
  p2: { x: ENGINE_TRAPEZOID.xTopRight,    y: ENGINE_TRAPEZOID.yMin }, // far-right
  p3: { x: ENGINE_TRAPEZOID.xBottomRight, y: ENGINE_TRAPEZOID.yMax }, // near-right
  p4: { x: ENGINE_TRAPEZOID.xBottomLeft,  y: ENGINE_TRAPEZOID.yMax }, // near-left
};

interface BoundingBoxOverlayProps {
  detections: Detection[];
}

const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({ detections }) => {
  if (!detections) return null;

  // Helper to check if a point is inside the trapezoid
  const isInsideTrapezoid = (x: number, y: number) => {
    const clampedY = Math.min(y, TRAPEZOID.p3.y);
    if (clampedY < TRAPEZOID.p1.y) return false;

    // Linear interpolation for X bounds at a given Y
    const t = (clampedY - TRAPEZOID.p1.y) / (TRAPEZOID.p3.y - TRAPEZOID.p1.y);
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

// Custom equality: skip re-render if the detections list is "the same" by
// content. Default React.memo does a shallow ref check, but the parent
// passes a fresh array reference on every state update — so without this,
// memo never short-circuits. We compare length + per-detection bbox snap
// (rounded to 2 decimal places) + classId. That's ~50 comparisons in the
// worst case (10 detections × 5 fields), but it's all sync arithmetic
// vs the alternative which is a full SVG scene rebuild.
function detectionsEqual(prev: Detection[] | null | undefined, next: Detection[] | null | undefined): boolean {
  if (prev === next) return true;
  if (!prev || !next) return false;
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i++) {
    const a = prev[i];
    const b = next[i];
    if (a.classId !== b.classId) return false;
    // Round to 2 decimals — boxes that wiggle by < 1% don't visually matter
    if (Math.round(a.x1 * 100) !== Math.round(b.x1 * 100)) return false;
    if (Math.round(a.y1 * 100) !== Math.round(b.y1 * 100)) return false;
    if (Math.round(a.x2 * 100) !== Math.round(b.x2 * 100)) return false;
    if (Math.round(a.y2 * 100) !== Math.round(b.y2 * 100)) return false;
  }
  return true;
}

export default React.memo(BoundingBoxOverlay, (prev, next) =>
  detectionsEqual(prev.detections, next.detections)
);