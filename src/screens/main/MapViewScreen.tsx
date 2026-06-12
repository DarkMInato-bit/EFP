import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, PermissionsAndroid, Platform } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useIsFocused } from '@react-navigation/native';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MapLibreGL from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from '../../styles/screens/main/mapviewstyle';
import { useTheme } from '../../context/ThemeContext';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';
import GeocodingService from '../../utils/GeocodingService';
import VoiceCommandService from '../../utils/VoiceCommandService';
import OfflineMapService from '../../utils/OfflineMapService';
import LocationService from '../../utils/LocationService';
import { DeviceEventEmitter } from 'react-native';
import { useWalkthrough } from '../../context/WalkthroughContext';

MapLibreGL.setAccessToken(null);

type Props = BottomTabScreenProps<MainTabParamList, 'MapTab'>;

interface Location {
  latitude: number;
  longitude: number;
}

const MapViewScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isWalkthroughActive } = useWalkthrough();

  // Handle destination passed via route params (e.g. from App.tsx voice handler)
  useEffect(() => {
    const dest = route.params?.voiceDestination;
    if (dest) {
      handleVoiceSearch(dest);
      // Clear the param so it doesn't re-trigger if the screen re-focuses
      navigation.setParams({ voiceDestination: undefined });
    }
  }, [route.params?.voiceDestination]);
  // Tab navigators keep every tab mounted, so MapLibreGL would keep rendering
  // its GL context (and burning GPU) even when the user is on the Navigation
  // tab — which is exactly when the Camera + TFLite need that GPU. Gating the
  // map render on focus eliminates that contention.
  const isFocused = useIsFocused();
  const [endLocation, setEndLocation] = useState<Location | null>(null);
  const [routeGeoJSON, setRouteGeoJSON] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [routeDistance, setRouteDistance] = useState<number | null>(null);
  const [destinationPlaceName, setDestinationPlaceName] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const lastPromptTimeRef = useRef(0);
  const hasDownloadedInitialMap = useRef(false);
  // Mirror isListening into a ref so the DeviceEventEmitter listener (created
  // once in useEffect) sees the current value instead of the stale closure
  // captured at mount time.
  const isListeningRef = useRef(false);

  const osmStyle = {
    version: 8,
    sources: {
      osm: {
        type: 'raster',
        tiles: [
          'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
          'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
          'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png'
        ],
        tileSize: 256,
        attribution: '&copy; OpenStreetMap Contributors',
        maxzoom: 19
      }
    },
    layers: [
      {
        id: 'osm',
        type: 'raster',
        source: 'osm'
      }
    ]
  };



  useEffect(() => {
    // Sync with global LocationService
    const initialLocation = LocationService.getLocation();
    if (initialLocation) {
      setUserLocation(initialLocation);
    }

    const locationSubscription = DeviceEventEmitter.addListener('onLocationUpdate', (loc) => {
      setUserLocation(loc);

      // Auto-download removed. The previous behaviour silently kicked off
      // an OfflineMapService download of ~20-50 MB of tiles every time the
      // user opened the map screen, which (a) was unexpected (no consent),
      // (b) consumed mobile data, and (c) created the loud "Updating
      // offline maps…" TTS prompt. If the user wants offline maps they
      // can trigger it explicitly via the (yet-to-add) settings toggle.
      if (!hasDownloadedInitialMap.current) {
        hasDownloadedInitialMap.current = true;
        TTSService.speak('Your location has been found.');
      }
    });

    if (!isWalkthroughActive) {
      TTSService.speak("Map Screen. Say 'Assistant' followed by 'Find' followed by a place name, or long press on the map. Your current location will be used as the starting point.");
    }

    const voiceSubscription = DeviceEventEmitter.addListener('onVoiceCommand', async (text: string) => {
      console.log('MapViewScreen received voice command:', text);
      // Ignore commands that come in too quickly after a prompt (self-listening protection)
      if (isListeningRef.current && (Date.now() - lastPromptTimeRef.current > 1500)) {
        handleVoiceSearch(text);
      }
    });

    // Driven by App.tsx's voice handler when the user says
    //   "assistant navigate to <place>"
    // This bypasses the manual mic button entirely.
    const mapDestSubscription = DeviceEventEmitter.addListener(
      'mapVoiceDestination',
      (place: string) => {
        if (typeof place === 'string' && place.trim().length > 0) {
          handleVoiceSearch(place.trim());
        }
      }
    );

    return () => {
      locationSubscription.remove();
      voiceSubscription.remove();
      mapDestSubscription.remove();
      TTSService.stop();
    };
  }, []);

  // Refetch the route ONLY when the destination changes — not on every GPS
  // tick. Previously this depended on [userLocation, endLocation] which
  // re-fired ~every 3 s while LocationService was emitting updates, causing
  // a continuous OSRM request loop AND a "Route calculated. Distance is X
  // km" TTS announcement every few seconds (fighting with the camera-screen
  // navigation TTS). We capture the current userLocation at the moment the
  // destination is set and use that as the start point.
  useEffect(() => {
    if (!endLocation) {
      setRouteGeoJSON(null);
      setRouteDistance(null);
      return;
    }
    const start = userLocation || LocationService.getLocation();
    if (start) {
      fetchRoute(start, endLocation);
    }
    // Intentionally NOT depending on userLocation — see comment above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endLocation]);

  const fetchRoute = async (start: Location, end: Location) => {
    try {
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?overview=full&geometries=geojson`
      );
      const json = await response.json();
      if (json.code === 'Ok' && json.routes && json.routes.length > 0) {
        const route = json.routes[0];
        const geometry = route.geometry;
        const distanceInKm = (route.distance / 1000).toFixed(2);

        setRouteGeoJSON({
          type: 'Feature',
          geometry: geometry,
          properties: {},
        });
        setRouteDistance(parseFloat(distanceInKm));
        TTSService.speak(`Route calculated. Distance is ${distanceInKm} kilometers.`);
      } else {
        TTSService.speak("Could not find a route.");
        setRouteGeoJSON(null);
        setRouteDistance(null);
      }
    } catch (error) {
      console.error("Routing error:", error);
      TTSService.speak("Error connecting to routing service.");
      setRouteGeoJSON(null);
      setRouteDistance(null);
    }
  };

  const handleMapPress = (event: any) => {
    const { geometry } = event;
    const [longitude, latitude] = geometry.coordinates;
    const newLocation = { latitude, longitude };
    TTSService.speak("Destination set.");
    setEndLocation(newLocation);
  };

  const handleVoiceSearch = async (query: string) => {
    setIsListening(false);
    isListeningRef.current = false;
    setIsGeocoding(true);

    // Repeat what was heard to help the user identify noise issues
    TTSService.speak(`I heard: ${query}. Searching...`);

    // Pass user location for geographic bias so Nominatim returns nearby results
    const result = await GeocodingService.search(
      query,
      userLocation ? { latitude: userLocation.latitude, longitude: userLocation.longitude } : undefined,
    );
    setIsGeocoding(false);

    if (result) {
      setEndLocation({ latitude: result.latitude, longitude: result.longitude });
      setDestinationPlaceName(result.displayName);
      TTSService.speak(`Destination set to ${result.displayName.split(',')[0]}. Calculating route.`);
    } else {
      TTSService.speak("I couldn't find that location. Please try again with a more specific name.");
    }
  };

  const startVoiceDestinationSelection = () => {
    setIsListening(true);
    isListeningRef.current = true;
    lastPromptTimeRef.current = Date.now();

    // First, speak the prompt
    TTSService.speak("Please say your destination. I will listen in 3, 2, 1, now.");

    // Listen for when the prompt finishes
    const finishSub = DeviceEventEmitter.addListener('TTS_FINISH', () => {
      // Small delay to ensure the microphone doesn't catch the word 'now'
      setTimeout(() => {
        VoiceCommandService.openCommandWindow();
        finishSub.remove();
      }, 500);
    });
  };

  const clearLocations = () => {
    setEndLocation(null);
    setRouteGeoJSON(null);
    setRouteDistance(null);
    setDestinationPlaceName(null);
  };

  const handleStartNavigation = () => {
    if (!userLocation) {
      TTSService.speak("Please wait for your location to be found.");
      return;
    }
    if (!endLocation) {
      TTSService.speak("Please select a destination first by saying 'find' and the place name.");
      return;
    }
    navigation.navigate('NavigationTab', {
      start: userLocation,
      end: endLocation,
      distance: routeDistance || undefined,
      destinationName: destinationPlaceName || `Destination at ${endLocation.latitude.toFixed(4)}, ${endLocation.longitude.toFixed(4)}`,
      routeGeoJSON: routeGeoJSON || undefined,
    });
  };

  // Voice-triggered "start navigation". Subscribed in a separate effect so
  // the listener closure picks up the latest userLocation / endLocation /
  // routeGeoJSON each time those change — re-subscribing on dependency
  // change is cheap and avoids the stale-closure trap (the static map
  // destination listener has a similar issue, but for stable values).
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      'startNavigationRequested',
      () => {
        handleStartNavigation();
      }
    );
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLocation, endLocation, routeDistance, destinationPlaceName, routeGeoJSON]);

  const handleDownloadOffline = async (loc?: Location) => {
    if (isDownloading) return; // Prevent concurrent downloads
    const targetLoc = loc || userLocation;
    if (!targetLoc) return;

    setIsDownloading(true);
    setDownloadProgress(0);
    // Be a bit more subtle for automatic downloads
    TTSService.speak("Updating offline maps for your current area.");

    const delta = 0.05; // Approx 5km radius
    const bounds: [[number, number], [number, number]] = [
      [targetLoc.longitude - delta, targetLoc.latitude - delta], // Southwest
      [targetLoc.longitude + delta, targetLoc.latitude + delta], // Northeast
    ];

    try {
      await OfflineMapService.downloadRegion(
        `Map_${targetLoc.latitude.toFixed(2)}_${targetLoc.longitude.toFixed(2)}`,
        bounds,
        (progress) => {
          setDownloadProgress(Math.round(progress.percentage));
          if (progress.percentage >= 100) {
            setIsDownloading(false);
            TTSService.speak("Offline maps updated.");
          }
        },
        (error) => {
          console.error("Offline download error:", error);
          setIsDownloading(false);
          const errorMsg = error?.message || error || "unknown error";
          TTSService.speak(`Map download failed. Error: ${errorMsg}. Please check your connection.`);
        }
      );
    } catch (e) {
      setIsDownloading(false);
      TTSService.speak("An error occurred while starting the download.");
    }
  };

  const createCircle = (center: Location, radiusInMeters: number = 500) => {
    const points = 64;
    const coords = {
      latitude: center.latitude,
      longitude: center.longitude,
    };

    const km = radiusInMeters / 1000;
    const ret = [];
    const distanceX = km / (111.32 * Math.cos((coords.latitude * Math.PI) / 180));
    const distanceY = km / 110.574;

    for (let i = 0; i < points; i++) {
      const theta = (i / points) * (2 * Math.PI);
      const x = distanceX * Math.cos(theta);
      const y = distanceY * Math.sin(theta);
      ret.push([coords.longitude + x, coords.latitude + y]);
    }
    ret.push(ret[0]);

    return {
      type: 'Feature' as const,
      geometry: {
        type: 'Polygon' as const,
        coordinates: [ret],
      },
      properties: {},
    };
  };

  return (
    <View style={styles.wrapper}>
      {isFocused && userLocation ? (
        // Only mount the MapView once we have a real GPS fix. Previously
        // the map mounted immediately with a fallback Lahore centre
        // (74.36, 31.52) and aggressively fetched tiles for that region
        // before the user's actual location arrived — which is what the
        // video showed flashing Lahore tiles on first open.
        <MapLibreGL.MapView
          style={styles.map}
          mapStyle={osmStyle}
          onLongPress={handleMapPress}
          logoEnabled={false}
          attributionEnabled={true}
          attributionPosition={{ bottom: 8, right: 8 }}
        >
          <MapLibreGL.Camera
            zoomLevel={14}
            centerCoordinate={[userLocation.longitude, userLocation.latitude]}
            animationDuration={1000}
          />

          {userLocation && (
            <MapLibreGL.ShapeSource id="coverageCircle" shape={createCircle(userLocation, 500)}>
              <MapLibreGL.FillLayer
                id="coverageFill"
                style={{
                  fillColor: '#3b9ddd',
                  fillOpacity: 0.15,
                }}
              />
              <MapLibreGL.LineLayer
                id="coverageBorder"
                style={{
                  lineColor: '#3b9ddd',
                  lineWidth: 2,
                  lineOpacity: 0.5,
                }}
              />
            </MapLibreGL.ShapeSource>
          )}
          {routeGeoJSON && (
            <MapLibreGL.ShapeSource id="routeSource" shape={routeGeoJSON}>
              <MapLibreGL.LineLayer
                id="routeFill"
                style={{
                  lineColor: '#3b9ddd',
                  lineWidth: 6,
                  lineOpacity: 0.8,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            </MapLibreGL.ShapeSource>
          )}
          {userLocation && (
            <MapLibreGL.PointAnnotation
              id="userLocation"
              coordinate={[userLocation.longitude, userLocation.latitude]}
            >
              <View style={localStyles.userLocationDot}>
                <View style={localStyles.userLocationDotInner} />
              </View>
            </MapLibreGL.PointAnnotation>
          )}



          {endLocation && (
            <MapLibreGL.PointAnnotation
              id="endMarker"
              coordinate={[endLocation.longitude, endLocation.latitude]}
            >
              <View style={[styles.marker, { backgroundColor: colors.secondary }]} />
            </MapLibreGL.PointAnnotation>
          )}
        </MapLibreGL.MapView>
      ) : (
        // Placeholder so the layout doesn't collapse while the map isn't
        // mounted; the overlay UI on top still renders normally.
        <View style={[styles.map, { backgroundColor: colors.background }]} />
      )}

      <View
        style={[
          styles.overlayContainer,
          {
            paddingTop: insets.top + 10,
            paddingBottom: Math.max(insets.bottom, 20) + 120
          }
        ]}
        pointerEvents="box-none"
      >
        <View pointerEvents="box-none">
          {/* Start point is always user's GPS location — no manual selection needed */}
          <View style={styles.topBar}>
            <AccessibleButton
              label={endLocation
                ? `Destination set${destinationPlaceName ? ': ' + destinationPlaceName.split(',')[0] : ''}. Tap to change.`
                : 'Tap to search destination by voice, or long press on the map.'}
              style={[styles.destinationInput, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={startVoiceDestinationSelection}
              disabled={isGeocoding}
            >
              <Text style={[styles.destinationText, { color: colors.textDark }]} numberOfLines={1}>
                {endLocation
                  ? (destinationPlaceName ? destinationPlaceName.split(',')[0] : 'Destination Set')
                  : 'Search Destination (Voice)'}
              </Text>
            </AccessibleButton>
            {/* Mic button removed — destinations are now set via the voice
                command "assistant find <place>", not a tap-to-record button.
                The clear button below stays so the user can wipe a wrong
                destination without going through the voice flow again. */}
            <AccessibleButton
              label="Clear destination"
              style={[styles.locationIcon, { backgroundColor: colors.surface }]}
              onPress={() => {
                TTSService.speak("Destination cleared.");
                clearLocations();
              }}
            >
              <MaterialIcons name="refresh" size={24} color={colors.primary} />
            </AccessibleButton>
          </View>

          {routeDistance && (
            <View style={[localStyles.distanceCard, { backgroundColor: colors.surface }]}>
              <MaterialIcons name="straighten" size={20} color={colors.primary} />
              <Text style={[localStyles.distanceText, { color: colors.textDark }]}>
                Distance: {routeDistance} km
              </Text>
            </View>
          )}

          {isDownloading && (
            <View style={[localStyles.distanceCard, { backgroundColor: colors.surface, marginTop: 10 }]}>
              <MaterialIcons name="cloud-download" size={20} color={colors.primary} />
              <Text style={[localStyles.distanceText, { color: colors.textDark }]}>
                Downloading: {downloadProgress}%
              </Text>
            </View>
          )}
        </View>

        <View style={{ flex: 1 }} pointerEvents="none" />

        <AccessibleButton
          label="Start Navigation"
          style={[
            styles.bottomButton,
            { backgroundColor: colors.primary },
            (!userLocation || !endLocation) && { opacity: 0.5 }
          ]}
          onPress={handleStartNavigation}
          disabled={!userLocation || !endLocation}
        >
          <Text style={[styles.bottomButtonText, { color: colors.textLight }]}>Start Navigation</Text>
        </AccessibleButton>
      </View>
    </View>
  );
};

const localStyles = StyleSheet.create({
  userLocationDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(59, 157, 221, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  userLocationDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#3b9ddd',
  },
  distanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  distanceText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default MapViewScreen;