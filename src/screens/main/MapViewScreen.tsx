import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, PermissionsAndroid, Platform } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useIsFocused } from '@react-navigation/native';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MapLibreGL from '@maplibre/maplibre-react-native';
import Geolocation from '@react-native-community/geolocation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from '../../styles/screens/main/mapviewstyle';
import { useTheme } from '../../context/ThemeContext';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';
import GeocodingService from '../../utils/GeocodingService';
import VoiceCommandService from '../../utils/VoiceCommandService';
import { DeviceEventEmitter } from 'react-native';

MapLibreGL.setAccessToken(null);

type Props = BottomTabScreenProps<MainTabParamList, 'MapTab'>;

interface Location {
  latitude: number;
  longitude: number;
}

const MapViewScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  // Tab navigators keep every tab mounted, so MapLibreGL would keep rendering
  // its GL context (and burning GPU) even when the user is on the Navigation
  // tab — which is exactly when the Camera + TFLite need that GPU. Gating the
  // map render on focus eliminates that contention.
  const isFocused = useIsFocused();
  const [startLocation, setStartLocation] = useState<Location | null>(null);
  const [endLocation, setEndLocation] = useState<Location | null>(null);
  const [selectionMode, setSelectionMode] = useState<'start' | 'end'>('start');
  const [routeGeoJSON, setRouteGeoJSON] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [routeDistance, setRouteDistance] = useState<number | null>(null);
  const [destinationPlaceName, setDestinationPlaceName] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const watchIdRef = useRef<number | null>(null);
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

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location to show your position on the map.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const startLocationTracking = () => {
    watchIdRef.current = Geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ latitude, longitude });
      },
      (error) => {
        console.error('Location tracking error:', error.code, error.message);
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10, // Update every 10 meters
        interval: 5000, // Update every 5 seconds
        fastestInterval: 2000,
      }
    );
  };

  useEffect(() => {
    const initLocation = async () => {
      const hasPermission = await requestLocationPermission();
      if (hasPermission) {
        Geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setUserLocation({ latitude, longitude });
            TTSService.speak('Your location has been found.');
          },
          (error) => {
            console.error('High accuracy location error:', error.code, error.message);
            Geolocation.getCurrentPosition(
              (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ latitude, longitude });
                TTSService.speak('Your approximate location has been found.');
              },
              (fallbackError) => {
                console.error('Fallback location error:', fallbackError.code, fallbackError.message);
                let errorMessage = 'Unable to get your location. ';
                switch (fallbackError.code) {
                  case 1:
                    errorMessage += 'Location permission denied.';
                    break;
                  case 2:
                    errorMessage += 'Location unavailable. Please enable GPS.';
                    break;
                  case 3:
                    errorMessage += 'Location request timed out. Please go outside or near a window.';
                    break;
                  default:
                    errorMessage += fallbackError.message;
                }
                TTSService.speak(errorMessage);
              },
              {
                enableHighAccuracy: false,
                timeout: 10000,
                maximumAge: 300000
              }
            );
          },
          {
            enableHighAccuracy: true,
            timeout: 30000,
            maximumAge: 10000
          }
        );
        startLocationTracking();
      } else {
        TTSService.speak('Location permission is required to show your position on the map.');
      }
    };

    initLocation();
    TTSService.speak("Map Screen. Use the microphone button to set your destination by voice, or long press on the map.");

    const voiceSubscription = DeviceEventEmitter.addListener('onVoiceCommand', async (text: string) => {
      console.log('MapViewScreen received voice command:', text);
      if (isListeningRef.current) {
        handleVoiceSearch(text);
      }
    });

    return () => {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
      voiceSubscription.remove();
      TTSService.stop();
    };
  }, []);

  useEffect(() => {
    const getRoute = async () => {
      if (startLocation && endLocation) {
        await fetchRoute(startLocation, endLocation);
      } else {
        setRouteGeoJSON(null);
        setRouteDistance(null);
      }
    };
    getRoute();
  }, [startLocation, endLocation]);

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

    if (selectionMode === 'start') {
      TTSService.speak("Start location set.");
      setStartLocation(newLocation);
      setSelectionMode('end');
      TTSService.speak("Now, long press for destination, or use the voice search button.");
    } else {
      TTSService.speak("Destination set.");
      setEndLocation(newLocation);
      setSelectionMode('start');
    }
  };

  const handleVoiceSearch = async (query: string) => {
    setIsListening(false);
    isListeningRef.current = false;
    setIsGeocoding(true);
    TTSService.speak(`Searching for ${query}...`);

    const result = await GeocodingService.search(query);
    setIsGeocoding(false);
    
    if (result) {
      setEndLocation({ latitude: result.latitude, longitude: result.longitude });
      setDestinationPlaceName(result.displayName);
      TTSService.speak(`Destination set to ${result.displayName.split(',')[0]}. Calculating route.`);
    } else {
      TTSService.speak("I couldn't find that location. Please try again.");
    }
  };

  const startVoiceDestinationSelection = () => {
    setIsListening(true);
    isListeningRef.current = true;
    // Open the VoiceCommandService 7s window so the user's destination phrase
    // isn't dropped as "no wake word heard recently".
    VoiceCommandService.openCommandWindow();
    TTSService.speak("Please say your destination.");
  };

  const clearLocations = () => {
    setStartLocation(null);
    setEndLocation(null);
    setRouteGeoJSON(null);
    setRouteDistance(null);
    setSelectionMode('start');
  };

  const handleStartNavigation = () => {
    const finalStart = startLocation || userLocation;
    if (finalStart && endLocation) {
      navigation.navigate('NavigationTab', {
        start: finalStart,
        end: endLocation,
        distance: routeDistance || undefined,
        destinationName: destinationPlaceName || `Destination at ${endLocation.latitude.toFixed(4)}, ${endLocation.longitude.toFixed(4)}`,
        routeGeoJSON: routeGeoJSON || undefined,
      });
    } else {
      if (!finalStart) {
        TTSService.speak("Please wait for your location to be found.");
      } else if (!endLocation) {
        TTSService.speak("Please select a destination first.");
      }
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
      {isFocused ? (
        <MapLibreGL.MapView
          style={styles.map}
          mapStyle={osmStyle}
          onLongPress={handleMapPress}
          logoEnabled={false}
          attributionEnabled={true}
          attributionPosition={{ bottom: 8, right: 8 }}
        >
        <MapLibreGL.Camera
          zoomLevel={userLocation ? 14 : 10}
          centerCoordinate={
            userLocation
              ? [userLocation.longitude, userLocation.latitude]
              : [74.3587, 31.5204]
          }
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

        {startLocation && (
          <MapLibreGL.PointAnnotation
            id="startMarker"
            coordinate={[startLocation.longitude, startLocation.latitude]}
          >
            <View style={[styles.marker, { backgroundColor: colors.primary }]} />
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
          <View style={styles.topBar}>
            <AccessibleButton
              label={startLocation ? 'Start point is set. Tap to re-select.' : 'Tap to select start point, then long press on map.'}
              style={[styles.destinationInput, { backgroundColor: colors.surface, borderColor: colors.border }, selectionMode === 'end' && { borderColor: colors.primary, borderWidth: 2 }]}
              onPress={() => setSelectionMode('start')}
            >
              <Text style={[styles.destinationText, { color: colors.textDark }]} numberOfLines={1}>
                {startLocation ? 'Start Set' : 'Select Start (Long Press)'}
              </Text>
            </AccessibleButton>
            <AccessibleButton
              label="Clear locations"
              style={[styles.locationIcon, { backgroundColor: colors.surface }]}
              onPress={() => {
                TTSService.speak("Locations cleared.");
                clearLocations();
              }}
            >
              <MaterialIcons name="refresh" size={24} color={colors.primary} />
            </AccessibleButton>
          </View>

          <View style={styles.topBar}>
            <AccessibleButton
              label={endLocation ? 'Destination is set. Tap to re-select.' : 'Tap to select destination, then long press on map, or use the voice button below.'}
              style={[styles.destinationInput, { backgroundColor: colors.surface, borderColor: colors.border }, selectionMode === 'start' && { borderColor: colors.primary, borderWidth: 2 }]}
              onPress={() => setSelectionMode('end')}
            >
              <Text style={[styles.destinationText, { color: colors.textDark }]} numberOfLines={1}>
                {endLocation ? 'End Set' : 'Select End (Long Press)'}
              </Text>
            </AccessibleButton>
            <AccessibleButton
              label="Set destination by voice"
              style={[styles.locationIcon, { backgroundColor: colors.surface }, isListening && { backgroundColor: colors.primary }]}
              onPress={startVoiceDestinationSelection}
              disabled={isGeocoding}
            >
              <MaterialIcons 
                name={isListening ? "mic" : "mic-none"} 
                size={24} 
                color={isListening ? colors.textLight : colors.primary} 
              />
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
        </View>

        <View style={{ flex: 1 }} pointerEvents="none" />

        <AccessibleButton
          label="Start Navigation"
          style={[
            styles.bottomButton,
            { backgroundColor: colors.primary },
            (!startLocation || !endLocation) && { opacity: 0.5 }
          ]}
          onPress={handleStartNavigation}
          disabled={!startLocation || !endLocation}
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