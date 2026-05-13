

// export default NavigationScreen;
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useIsFocused } from '@react-navigation/native';
import { Camera, useCameraDevice, useFrameProcessor } from 'react-native-vision-camera';
import { runAtTargetFps } from 'react-native-vision-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from '../../styles/screens/main/navigationStyles';
import { useTheme } from '../../context/ThemeContext';
import { saveTrip } from '../../database/userDatabase';
import TTSService from '../../utils/TTSService';
import AccessibleButton from '../../components/AccessibleButton';
import BoundingBoxOverlay from '../../components/BoundingBoxOverlay';
import { useObjectDetection, Detection } from '../../hooks/useObjectDetection';
import { NavigationEngine } from '../../utils/NavigationEngine';
import Geolocation from '@react-native-community/geolocation';
import {
  calculateDistance,
  formatDistance,
  bearingBetween,
  turnInstruction,
  nearestRouteIndex,
} from '../../utils/locationUtils';

type Props = BottomTabScreenProps<MainTabParamList, 'NavigationTab'>;

const NavigationScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const params = route.params;
  const destinationText = params ? 'Navigating to Plan Set' : 'Navigation Started';

  // ✅ Use back camera
  const device = useCameraDevice('back');
  const [hasPermission, setHasPermission] = useState(false);
  const isFocused = useIsFocused();
  const isActive = isFocused && hasPermission && !!device;

  // Navigation Engine hookup
  const engineRef = React.useRef(new NavigationEngine());
  const [instruction, setInstruction] = useState('Keep your camera straight');
  const [currentDistance, setCurrentDistance] = useState<number | null>(params?.distance || null);
  const watchIdRef = React.useRef<number | null>(null);

  // Path-guidance state — kept in refs so the watchPosition callback (which
  // fires from native and doesn't trigger re-renders) can mutate them without
  // restarting the watcher.
  // recentPositions: last few GPS samples used to estimate heading from motion.
  const recentPositionsRef = React.useRef<{ lat: number; lon: number }[]>([]);
  // Throttle path-guidance announcements to one every 8s so they don't fight
  // with the obstacle TTS calls coming from handleDetections.
  const lastRouteSpokenRef = React.useRef(0);
  const arrivedRef = React.useRef(false);
  // Pre-extract the OSRM coordinate list ([lon, lat] pairs) for fast lookups.
  const routeCoords: [number, number][] = React.useMemo(() => {
    const coords = params?.routeGeoJSON?.geometry?.coordinates;
    return Array.isArray(coords) ? coords : [];
  }, [params?.routeGeoJSON]);

  // Object detection state
  const [detections, setDetections] = useState<Detection[]>([]);

  // Wrapper around setDetections to also process navigation instructions.
  // Guidance fires whenever the user is on the camera screen, regardless of
  // whether a destination route is active — the user opens this screen
  // primarily for obstacle awareness, and route guidance is an addition to
  // (not a precondition for) object guidance.
  const handleDetections = useCallback((d: Detection[]) => {
    setDetections(d);
    const newInstruction = engineRef.current.generateInstruction(d);
    if (newInstruction) {
      setInstruction(newInstruction);
      TTSService.speak(newInstruction);
    }
  }, []);

  const { modelState, processFrame, detectionsShared } = useObjectDetection(handleDetections);

  // ✅ Frame processor on worklet thread.
  // Target 25 fps (40 ms cadence). The actual rate is bound by GPU inference
  // time — runAtTargetFps caps the upper bound; the `isProcessing` guard in
  // useObjectDetection drops frames that arrive while the previous one is
  // still being inferred, so we won't pile up backlogged work.
  const frameProcessor = useFrameProcessor(
    (frame) => {
      'worklet';
      runAtTargetFps(25, () => {
        'worklet';
        processFrame(frame);
      });
    },
    [processFrame]
  );

  // Permissions + Geolocation + trip saving
  useEffect(() => {
    const init = async () => {
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === 'granted');

      if (params) {
        // Reset per-trip path-guidance state so a fresh start doesn't inherit
        // "arrived" from a previous run or hold off speaking due to an old
        // throttle timestamp.
        recentPositionsRef.current = [];
        lastRouteSpokenRef.current = 0;
        arrivedRef.current = false;

        const distStr = params.distance ? `Distance to target is ${formatDistance(params.distance)}.` : '';
        TTSService.speak(`Navigation started. ${distStr} Please keep your camera straight.`);

        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

        const lat = params?.end?.latitude?.toFixed(4) ?? 'Unknown';
        const lng = params?.end?.longitude?.toFixed(4) ?? 'Unknown';
        const tripDistance = params.distance ? formatDistance(params.distance) : 'Unknown';

        try {
          await saveTrip({
            location: params.destinationName || `Trip to ${lat}, ${lng}`,
            date: dateStr,
            time: timeStr,
            distance: tripDistance,
          });
        } catch (e) {
          console.error('Failed to save trip:', e);
        }

        // Start watching location for real-time distance updates AND
        // path-aware turn guidance.
        watchIdRef.current = Geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;

            // 1. Distance to destination — drives the on-screen counter and
            //    arrival detection.
            const remainingKm = calculateDistance(
              latitude, longitude,
              params.end.latitude, params.end.longitude,
            );
            setCurrentDistance(remainingKm);

            if (arrivedRef.current) return;

            // Arrival: within ~15m of the destination.
            if (remainingKm < 0.015) {
              arrivedRef.current = true;
              TTSService.speak('You have arrived at your destination.');
              return;
            }

            // 2. Push the new sample into a ring buffer of the last 4 fixes,
            //    then estimate heading from the oldest→newest vector. We need
            //    at least one previous fix that's > ~5m away to get a stable
            //    bearing — closer than that is dominated by GPS jitter.
            const positions = recentPositionsRef.current;
            positions.push({ lat: latitude, lon: longitude });
            if (positions.length > 4) positions.shift();
            if (positions.length < 2) return;
            const oldest = positions[0];
            const movedKm = calculateDistance(
              oldest.lat, oldest.lon, latitude, longitude,
            );
            if (movedKm < 0.005) return; // user hasn't moved enough to estimate heading
            const heading = bearingBetween(
              oldest.lat, oldest.lon, latitude, longitude,
            );

            // 3. Choose the bearing target. With a route, look ahead ~3 points
            //    from the user's nearest segment so we steer toward where the
            //    path is *going* rather than the closest curb. Without a route,
            //    just bearing-line to the destination.
            let targetBearing: number;
            if (routeCoords.length > 0) {
              const idx = nearestRouteIndex(routeCoords, latitude, longitude);
              const lookahead = Math.min(routeCoords.length - 1, idx + 3);
              const [tlon, tlat] = routeCoords[lookahead];
              targetBearing = bearingBetween(latitude, longitude, tlat, tlon);
            } else {
              targetBearing = bearingBetween(
                latitude, longitude,
                params.end.latitude, params.end.longitude,
              );
            }

            // 4. Throttle path guidance to once every 8s so it doesn't crowd
            //    the obstacle announcements coming from handleDetections.
            const now = Date.now();
            if (now - lastRouteSpokenRef.current < 8000) return;
            lastRouteSpokenRef.current = now;

            const turn = turnInstruction(heading, targetBearing);
            const distStr = formatDistance(remainingKm);
            const phrase = (() => {
              switch (turn) {
                case 'forward':       return `Continue forward. ${distStr} to go.`;
                case 'slight-left':   return `Bear slightly left. ${distStr} remaining.`;
                case 'slight-right':  return `Bear slightly right. ${distStr} remaining.`;
                case 'left':          return `Turn left. ${distStr} remaining.`;
                case 'right':         return `Turn right. ${distStr} remaining.`;
                case 'around':        return `Turn around. You are heading the wrong way.`;
              }
            })();
            TTSService.speak(phrase);
          },
          (error) => console.error('Location error:', error),
          { enableHighAccuracy: true, distanceFilter: 5 }
        );
      } else {
        TTSService.speak('Navigation started. Keep your camera pointed forward.');
      }
    };

    init();

    return () => {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
      TTSService.stop();
    };
  }, [params]);

  // Stop TTS when screen loses focus
  useEffect(() => {
    if (!isFocused) {
      TTSService.stop();
    }
  }, [isFocused]);

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>

      {/* ── Camera Feed ─────────────────────────────────────── */}
      {device != null && hasPermission ? (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
          pixelFormat="rgb"
          frameProcessor={modelState === 'loaded' ? frameProcessor : undefined}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, {
          backgroundColor: 'black',
          justifyContent: 'center',
          alignItems: 'center'
        }]}>
          <Text style={{ color: 'white' }}>Camera Loading...</Text>
        </View>
      )}

      {/* ── Bounding Box Overlay ─────────────────────────────── */}
      <BoundingBoxOverlay detections={detections} />

      {/* ── Model State Indicators ───────────────────────────── */}
      {modelState === 'loading' && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Loading detection model...</Text>
        </View>
      )}

      {modelState === 'error' && (
        <View style={styles.loadingOverlay}>
          <MaterialIcons name="error-outline" size={40} color="#FF3B30" />
          <Text style={styles.loadingText}>Failed to load model</Text>
        </View>
      )}

      {/* ── UI Overlay ───────────────────────────────────────── */}
      <View style={[
        styles.overlay,
        {
          paddingTop: insets.top + 20,
          paddingBottom: Math.max(insets.bottom, 20) + 120,
        }
      ]}>
        <View style={styles.header}>
          <Text style={styles.title}>{destinationText}</Text>
          <AccessibleButton
            label="Repeat current instruction"
            style={styles.speakerIcon}
            onPress={() => {
              const distAnnounce = currentDistance ? `Remaining distance: ${formatDistance(currentDistance)}.` : '';
              TTSService.speak(`${distAnnounce} ${instruction}`);
            }}
          >
            <MaterialIcons name="volume-up" size={30} color={colors.textLight} />
          </AccessibleButton>
        </View>
        <View style={{ flex: 1 }} />

        {currentDistance !== null && (
          <View style={[localStyles.distanceOverlay, { backgroundColor: colors.surface, marginBottom: 15 }]}>
            <MaterialIcons name="straighten" size={24} color={colors.primary} />
            <Text style={[localStyles.distanceText, { color: colors.textDark }]}>
              {formatDistance(currentDistance)} remaining
            </Text>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.instructionText}>
            {modelState === 'loaded' ? instruction : 'Keep your camera straight'}
          </Text>
        </View>
      </View>

    </View>
  );
};

const localStyles = StyleSheet.create({
  distanceOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 8,
  },
  distanceText: {
    marginLeft: 10,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default NavigationScreen;