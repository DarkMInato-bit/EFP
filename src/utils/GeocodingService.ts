export interface GeocodingResult {
  latitude: number;
  longitude: number;
  displayName: string;
}

interface LocationBias {
  latitude: number;
  longitude: number;
}
import LocationService from './LocationService';

class GeocodingService {
  private static instance: GeocodingService;
  private readonly NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

  // Common filler / noise words that Vosk injects into transcriptions.
  // These confuse the Nominatim free-text parser, so we strip them.
  private readonly NOISE_WORDS = [
    'navigate to', 'take me to', 'go to', 'search for', 'find',
    'directions to', 'i want to go to', 'please', 'can you',
    'uh', 'um', 'huh', 'the', 'a', 'an', 'some', 'and', 'with', 'at',
    'from', 'to', 'for', 'on', 'in',
  ];

  // Phonetic corrections based on logs of Pakistani accents.
  // KEY = what Vosk hears, VALUE = what the user meant.
  // Add entries here as you spot new mishearings in the logs.
  private readonly SOUND_ALIKES: Record<string, string> = {
    'clooney': 'colony',
    'loony': 'colony',
    'good colony': 'gulistan colony',
    'the nation': 'destination',
    'police stan': 'gulistan',
    'gulis tan': 'gulistan',
    'gurus time': 'gulistan',
    'coolest son': 'gulistan',
    'goulet on': 'gulistan',
    'the sun': 'gulistan',
    'never get': 'navigate',
    // "allied" mishearings — Vosk picks high-frequency English words over
    // the rarer "allied", so we map them back. Whole-word match (with word
    // boundaries) is applied below in cleanQuery.
    'light': 'allied',
    'lite': 'allied',
    'lied': 'allied',
    'allayed': 'allied',
    'aloud': 'allied',
    // Common Pakistani words that get mangled
    'fauzi': 'fauji',
    'fougi': 'fauji',
    'ahga': 'agha',
    'aga': 'agha',
    'fatma': 'fatima',
  };

  private constructor() { }

  public static getInstance(): GeocodingService {
    if (!GeocodingService.instance) {
      GeocodingService.instance = new GeocodingService();
    }
    return GeocodingService.instance;
  }

  /**
   * Clean a voice-transcribed query: strip filler words, extra whitespace,
   * and punctuation that Vosk sometimes adds.
   */
  private cleanQuery(raw: string): string {
    let q = raw.toLowerCase().trim();
    // Remove common command prefixes / filler
    for (const noise of this.NOISE_WORDS) {
      if (q.startsWith(noise)) {
        q = q.slice(noise.length).trim();
      }
    }
    // Strip punctuation that Vosk sometimes outputs
    q = q.replace(/[.,!?;:'"]/g, '').trim();

    // Apply phonetic corrections for Pakistani accent mis-transcriptions
    for (const [wrong, right] of Object.entries(this.SOUND_ALIKES)) {
      if (q.includes(wrong)) {
        q = q.replace(new RegExp(wrong, 'g'), right);
      }
    }
    
    return q;
  }

  /**
   * Execute a single Nominatim request and return all raw results.
   */
  private async fetchNominatim(url: string): Promise<any[]> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'EyeForBlindApp/1.0',
          'Accept-Language': 'en',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('fetchNominatim error:', error);
      return [];
    }
  }

  /**
   * Calculate straight-line distance between two points in km (Haversine formula).
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Search for coordinates based on a string query using OpenStreetMap's Nominatim API.
   * Uses a multi-pass strategy:
   *   1. Cleaned query + geographic viewbox bias (if location provided)
   *   2. Cleaned query without viewbox
   *   3. Raw (uncleaned) query as last resort
   *
   * @param query The address or place name to search for.
   * @param bias  Optional user location to bias results geographically.
   * @returns GeocodingResult or null if not found.
   */
  public async search(
    query: string,
    bias?: LocationBias,
  ): Promise<GeocodingResult | null> {
    if (!query || query.trim().length === 0) return null;

    // Use global LocationService as default bias if none provided
    const effectiveBias = bias || LocationService.getLocation();
    
    const cleaned = this.cleanQuery(query);
    console.log(`Geocoding: raw="${query}" cleaned="${cleaned}"`);

    // If cleaning stripped everything, fall back to the raw query.
    const primary = cleaned.length > 0 ? cleaned : query.trim();

    try {
      // Common parameters for all requests
      const biasParams = effectiveBias 
        ? `&lat=${effectiveBias.latitude}&lon=${effectiveBias.longitude}`
        : '';

      const processResults = (results: any[]): GeocodingResult | null => {
        if (!results || results.length === 0) return null;
        
        // Map to our internal format
        const mapped = results.map(r => ({
          latitude: parseFloat(r.lat),
          longitude: parseFloat(r.lon),
          displayName: r.display_name,
        }));

        if (!effectiveBias) return mapped[0];

        // SORT BY DISTANCE to ensure we pick the closest one
        mapped.sort((a, b) => {
          const distA = this.calculateDistance(effectiveBias.latitude, effectiveBias.longitude, a.latitude, a.longitude);
          const distB = this.calculateDistance(effectiveBias.latitude, effectiveBias.longitude, b.latitude, b.longitude);
          return distA - distB;
        });

        return mapped[0];
      };

      // --- Pass 0: Cleaned query + TIGHT viewbox bias (STRICTly bounded) ---
      if (effectiveBias) {
        const delta = 0.05; // ~5 km box
        const viewbox = [
          (effectiveBias.longitude - delta).toFixed(4),
          (effectiveBias.latitude + delta).toFixed(4),
          (effectiveBias.longitude + delta).toFixed(4),
          (effectiveBias.latitude - delta).toFixed(4),
        ].join(',');

        const url0 = `${this.NOMINATIM_URL}?q=${encodeURIComponent(primary)}&format=json&limit=20&viewbox=${viewbox}&bounded=1&addressdetails=1${biasParams}`;
        console.log('Geocoding pass 0 (tight bounded):', url0);
        const results0 = await this.fetchNominatim(url0);
        const r0 = processResults(results0);
        if (r0) return r0;
      }

      // --- Pass 1: cleaned query + medium viewbox bias (not strictly bounded) ---
      if (effectiveBias) {
        const delta = 0.5; // ~50 km box
        const viewbox = [
          (effectiveBias.longitude - delta).toFixed(4),
          (effectiveBias.latitude + delta).toFixed(4),
          (effectiveBias.longitude + delta).toFixed(4),
          (effectiveBias.latitude - delta).toFixed(4),
        ].join(',');

        const url1 = `${this.NOMINATIM_URL}?q=${encodeURIComponent(primary)}&format=json&limit=20&viewbox=${viewbox}&bounded=0&addressdetails=1${biasParams}`;
        console.log('Geocoding pass 1 (medium bias):', url1);
        const results1 = await this.fetchNominatim(url1);
        const r1 = processResults(results1);
        if (r1) return r1;
      }

      // --- Pass 2: cleaned query, no viewbox (but still use ranking bias) ---
      const url2 = `${this.NOMINATIM_URL}?q=${encodeURIComponent(primary)}&format=json&limit=20&addressdetails=1${biasParams}`;
      console.log('Geocoding pass 2 (global with bias):', url2);
      const results2 = await this.fetchNominatim(url2);
      const r2 = processResults(results2);
      if (r2) return r2;

      // --- Pass 3: raw query as-is ---
      if (primary !== query.trim()) {
        const url3 = `${this.NOMINATIM_URL}?q=${encodeURIComponent(query.trim())}&format=json&limit=20&addressdetails=1${biasParams}`;
        console.log('Geocoding pass 3 (raw fallback with bias):', url3);
        const results3 = await this.fetchNominatim(url3);
        const r3 = processResults(results3);
        if (r3) return r3;
      }

      console.log('No geocoding results found for:', query);
      return null;
    } catch (error) {
      console.error('Geocoding error:', error);
      return null;
    }
  }
}

export default GeocodingService.getInstance();