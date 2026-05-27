import GeocodingService from '../src/utils/GeocodingService';

describe('GeocodingService', () => {
  const mockUserLocation = {
    latitude: 31.4451,
    longitude: 73.0900
  };

  test('calculateDistance correctly uses Haversine formula', () => {
    // Distance between two points in Faisalabad (~1.1km)
    const lat1 = 31.4451, lon1 = 73.0900;
    const lat2 = 31.4551, lon2 = 73.1000;

    // @ts-ignore - accessing private method for test
    const distance = (GeocodingService as any).calculateDistance(lat1, lon1, lat2, lon2);

    expect(distance).toBeGreaterThan(1.4); // Approx 1.45km
    expect(distance).toBeLessThan(1.5);
  });

  test('search sorts results by physical proximity', async () => {
    // Mock the global fetch
    (globalThis as any).fetch = jest.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve([
          { lat: "32.0000", lon: "74.0000", display_name: "Far Location" }, // Far
          { lat: "31.4500", lon: "73.0950", display_name: "Near Location" } // Near
        ]),
      })
    ) as jest.Mock;

    const results = await GeocodingService.search('hospital', mockUserLocation);

    expect(results).toBeTruthy();
    // The closest result should be returned (it handles the sorting internally)
    expect(results?.displayName).toBe("Near Location");
  });

  test('cleans place names correctly', () => {
    // @ts-ignore - accessing private method
    const cleanQuery = GeocodingService.cleanQuery.bind(GeocodingService);
    expect(cleanQuery("navigate to Allied Hospital")).toContain("allied");
    expect(cleanQuery("the Allied Hospital")).toContain("allied");
    expect(cleanQuery("Allied Hospital")).toContain("allied");
  });
});
