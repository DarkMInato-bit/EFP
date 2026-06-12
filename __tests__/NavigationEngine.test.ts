import { NavigationEngine, NavigationDetection } from '../src/utils/NavigationEngine';

describe('NavigationEngine Collision Detection & Clamping', () => {
  let engine: NavigationEngine;

  beforeEach(() => {
    engine = new NavigationEngine();
  });

  test('Object completely inside the trapezoid triggers collision', () => {
    const detection: NavigationDetection = {
      classId: 0,
      className: 'person',
      score: 0.9,
      area: 0.1,
      centerX: 0.5,
      centerY: 0.6,
      x1: 0.45,
      y1: 0.5,
      x2: 0.55,
      y2: 0.7, // y2 is 0.7, well within yMin (0.40) and yMax (0.88)
    };

    expect(engine.checkCollision(detection)).toBe(true);
  });

  test('Object completely outside the trapezoid does not trigger collision', () => {
    const detection: NavigationDetection = {
      classId: 0,
      className: 'person',
      score: 0.9,
      area: 0.1,
      centerX: 0.1,
      centerY: 0.6,
      x1: 0.05,
      y1: 0.5,
      x2: 0.15,
      y2: 0.7,
    };

    expect(engine.checkCollision(detection)).toBe(false);
  });

  test('Object below trapezoid yMax (very close) is clamped and triggers collision', () => {
    // When d.y2 is 0.95 (greater than yMax 0.88), it should be clamped to 0.88
    // and correctly check centerX against the wide bottom of the trapezoid (0.02 - 0.98).
    const detection: NavigationDetection = {
      classId: 0,
      className: 'person',
      score: 0.9,
      area: 0.2,
      centerX: 0.5,
      centerY: 0.8,
      x1: 0.4,
      y1: 0.65,
      x2: 0.6,
      y2: 0.95, // below yMax
    };

    expect(engine.checkCollision(detection)).toBe(true);
  });

  test('getZoneDepth clamps and returns near for objects below yMax', () => {
    const detection: NavigationDetection = {
      classId: 0,
      className: 'person',
      score: 0.9,
      area: 0.2,
      centerX: 0.5,
      centerY: 0.8,
      x1: 0.4,
      y1: 0.65,
      x2: 0.6,
      y2: 0.95, // below yMax
    };

    expect(engine.getZoneDepth(detection)).toBe('near');
  });
});
