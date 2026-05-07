/**
 * Centralized constants for the Navigation Engine and UI Overlays
 */

export const SAFETY_ZONE = {
  xMin: 0.3,  // 30% from left
  xMax: 0.7,  // 70% from left (40% width corridor)
  yMin: 0.3,  // Ignore top 30%
  yMax: 1.0   // All the way to the bottom
};

export const NAVIGATION_CONFIG = {
  MIN_INSTRUCTION_INTERVAL: 1200,
  MOVEMENT_APPROACH_FACTOR: 1.25,
  MOVEMENT_AWAY_FACTOR: 0.75,
  MAX_HISTORY_LENGTH: 5
};
