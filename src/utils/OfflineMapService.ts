import MapLibreGL from '@maplibre/maplibre-react-native';

export interface OfflinePackProgress {
  name: string;
  percentage: number;
  completedResourceCount: number;
  requiredResourceCount: number;
}

class OfflineMapService {
  private static instance: OfflineMapService;

  private constructor() { }

  public static getInstance(): OfflineMapService {
    if (!OfflineMapService.instance) {
      OfflineMapService.instance = new OfflineMapService();
    }
    return OfflineMapService.instance;
  }

  /**
   * Create an offline pack for a given region.
   */
  public async downloadRegion(
    name: string,
    bounds: [[number, number], [number, number]],
    onProgress?: (progress: OfflinePackProgress) => void,
    onError?: (error: any) => void
  ): Promise<void> {
    try {
      if (!MapLibreGL.offlineManager) {
        throw new Error('MapLibre offlineManager is not available');
      }

      // Set tile limit right before starting the download to ensure native module is ready.
      MapLibreGL.offlineManager.setTileCountLimit(100000);

      // Check if pack already exists and delete it to allow refresh
      const packs = await MapLibreGL.offlineManager.getPacks();
      const existing = packs.find(p => p.name === name);
      if (existing) {
        console.log('OfflineMapService: Deleting existing pack', name);
        await MapLibreGL.offlineManager.deletePack(name);
      }

      console.log('OfflineMapService: Starting download for', name);

      // Simple OSM Raster style JSON as a base64 data URI.
      // This style matches exactly what is used in the MapViewScreen.
      const styleURL = 'data:application/json;base64,eyJ2ZXJzaW9uIjo4LCJzb3VyY2VzIjp7Im9zbSI6eyJ0eXBlIjoicmFzdGVyIiwidGlsZXMiOlsiaHR0cHM6Ly9hLnRpbGUub3BlbnN0cmVldG1hcC5vcmcve3p9L3t4fS97eX0ucG5nIiwiaHR0cHM6Ly9iLnRpbGUub3BlbnN0cmVldG1hcC5vcmcve3p9L3t4fS97eX0ucG5nIiwiaHR0cHM6Ly9jLnRpbGUub3BlbnN0cmVldG1hcC5vcmcve3p9L3t4fS97eX0ucG5nIl0sInRpbGVTaXplIjoyNTYsImF0dHJpYnV0aW9uIjoiwqkgT3BlblN0cmVldE1hcCBDb250cmlidXRvcnMifX0sImxheWVycyI6W3siaWQiOiJvc20iLCJ0eXBlIjoicmFzdGVyIiwic291cmNlIjoib3NtIn1dfQ==';

      await MapLibreGL.offlineManager.createPack(
        {
          name,
          styleURL,
          minZoom: 12,
          maxZoom: 16,
          bounds,
        },
        (pack, status) => {
          if (onProgress) {
            onProgress({
              name: pack.name || 'Unnamed Pack',
              percentage: status.percentage,
              completedResourceCount: status.completedResourceCount,
              requiredResourceCount: status.requiredResourceCount,
            });
          }
        },
        (pack, error) => {
          console.error('Offline download internal error:', error);
          if (onError) onError(error);
        }
      );
    } catch (error) {
      console.error('OfflineMapService error:', error);
      if (onError) onError(error);
    }
  }

  public async getPacks() {
    return await MapLibreGL.offlineManager.getPacks();
  }

  public async deletePack(name: string) {
    return await MapLibreGL.offlineManager.deletePack(name);
  }
}

export default OfflineMapService.getInstance();