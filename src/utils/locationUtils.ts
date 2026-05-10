export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return parseFloat(d.toFixed(2));
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Formats distance for display and speech.
 * @param distanceKm Distance in kilometers
 * @returns Formatted string (e.g., "1.2 km" or "500 m")
 */
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} meters`;
  }
  return `${distanceKm.toFixed(2)} km`;
}

/**
 * Initial bearing from point A to point B in degrees clockwise from north
 * (0 = N, 90 = E, 180 = S, 270 = W). Standard great-circle "forward azimuth".
 */
export function bearingBetween(
  lat1: number, lon1: number, lat2: number, lon2: number
): number {
  const φ1 = deg2rad(lat1);
  const φ2 = deg2rad(lat2);
  const Δλ = deg2rad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  return (θ * 180 / Math.PI + 360) % 360;
}

/**
 * Translates a heading vs. target bearing into a turn instruction. Uses the
 * shortest signed angular difference so the choice between "left" and "right"
 * is always whichever turn is smaller.
 *   < ±20°  → "Continue forward"
 *   < ±60°  → "Slight left/right"
 *   < ±150° → "Turn left/right"
 *   else    → "Turn around"
 */
export function turnInstruction(
  currentHeadingDeg: number, targetBearingDeg: number
): 'forward' | 'slight-left' | 'slight-right' | 'left' | 'right' | 'around' {
  let diff = (targetBearingDeg - currentHeadingDeg + 540) % 360 - 180; // [-180, 180]
  const abs = Math.abs(diff);
  if (abs < 20) return 'forward';
  if (abs < 60) return diff < 0 ? 'slight-left' : 'slight-right';
  if (abs < 150) return diff < 0 ? 'left' : 'right';
  return 'around';
}

/**
 * Given a route as an array of [lon, lat] coordinates and the user's current
 * position, returns the index of the nearest route point. Used to figure out
 * which segment of the route the user is currently on.
 */
export function nearestRouteIndex(
  route: [number, number][], lat: number, lon: number
): number {
  if (route.length === 0) return -1;
  let bestIdx = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < route.length; i++) {
    const [rlon, rlat] = route[i];
    const d = calculateDistance(lat, lon, rlat, rlon);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}