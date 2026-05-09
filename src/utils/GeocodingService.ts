export interface GeocodingResult {
  latitude: number;
  longitude: number;
  displayName: string;
}

class GeocodingService {
  private static instance: GeocodingService;
  private readonly NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

  private constructor() {}

  public static getInstance(): GeocodingService {
    if (!GeocodingService.instance) {
      GeocodingService.instance = new GeocodingService();
    }
    return GeocodingService.instance;
  }

  /**
   * Search for coordinates based on a string query using OpenStreetMap's Nominatim API.
   * @param query The address or place name to search for.
   * @returns GeocodingResult or null if not found.
   */
  public async search(query: string): Promise<GeocodingResult | null> {
    if (!query || query.trim().length === 0) return null;

    try {
      console.log(`Geocoding search for: ${query}`);
      const response = await fetch(
        `${this.NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=1`,
        {
          headers: {
            'User-Agent': 'EyeForBlindApp/1.0',
            'Accept-Language': 'en', // Prefer English results
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data && data.length > 0) {
        const result = data[0];
        return {
          latitude: parseFloat(result.lat),
          longitude: parseFloat(result.lon),
          displayName: result.display_name,
        };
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
