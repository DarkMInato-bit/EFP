

// export default NavigationScreen;
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Vibration } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useIsFocused } from '@react-navigation/native';
import { Camera, useCameraDevice, useCameraFormat, useFrameProcessor } from 'react-native-vision-camera';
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
import { DeviceEventEmitter } from 'react-native';
import {
  calculateDistance,
  formatDistance,
  bearingBetween,
  turnInstruction,
  nearestRouteIndex,
} from '../../utils/locationUtils';
import { useWalkthrough } from '../../context/WalkthroughContext';

type Props = BottomTabScreenProps<MainTabParamList, 'NavigationTab'>;

const NavigationScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { isWalkthroughActive } = useWalkthrough();
  const params = route.params;
  const destinationText = params ? 'Navigating to Plan Set' : 'Navigation Started';

  // ✅ Use back camera
  const device = useCameraDevice('back');
  const [hasPermission, setHasPermission] = useState(false);
  const isFocused = useIsFocused();
  const isActive = isFocused && hasPermission && !!device;

  // Pick the smallest camera format that's still usable. The default is full
  // HD (1920×1080) or higher, which forces the GPU to render ~6 megapixels
  // per frame at 30 fps just for the preview — leaving almost nothing for
  // the TFLite GPU delegate. We resize to 320×320 for inference anyway, so
  // the preview can be much smaller.
  //   - 1280×720 video resolution → ~3× less GPU bandwidth than 1080p
  //   - 30 fps cap (default is sometimes 60 on flagship devices)
  // useCameraFormat picks the closest available format on the actual device.
  const format = useCameraFormat(device, [
    { videoResolution: { width: 1280, height: 720 } },
    { photoResolution: { width: 1280, height: 720 } },
    { fps: 30 },
  ]);

  // Navigation Engine hookup
  const engineRef = React.useRef(new NavigationEngine());
  const [instruction, setInstruction] = useState('Keep your camera straight');
  const [currentDistance, setCurrentDistance] = useState<number | null>(params?.distance || null);
  // Latest distance kept in a ref for the location subscription. The state
  // (currentDistance) is only updated periodically to avoid re-rendering
  // the entire NavigationScreen — including the Camera component — every
  // time GPS ticks (~1 Hz).
  const latestDistanceRef = React.useRef<number | null>(params?.distance || null);
  const lastDistanceUiUpdateRef = React.useRef(0);
  // Ref holding our DeviceEventEmitter subscription so cleanup can remove it.
  const locationSubRef = React.useRef<{ remove: () => void } | null>(null);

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

  // setDetections throttle — the SVG overlay (react-native-svg) rebuilds
  // its scene graph on every re-render, which at 12 fps inference adds
  // ~25 ms/frame to the UI thread (this is what was producing 58% jank).
  // The engine still runs on every inference for TTS announcements; only
  // the visual overlay update is throttled. 200 ms = 5 fps overlay update,
  // imperceptibly slower visually but ~7 fewer re-renders per second.
  const lastDetectionUiUpdateRef = React.useRef(0);
  const DETECTION_UI_INTERVAL_MS = 200;

  // Haptic patterns. Single pulse for mid-tier "heads up", double pulse for
  // near-tier "stop". Built-in Vibration API — no extra dependency.
  // Throttled per-tier so we don't buzz constantly while an obstacle stays
  // in path (the spoken alert handles re-emphasis).
  const lastHapticAtRef = React.useRef(0);
  const HAPTIC_COOLDOWN_MS = 1500;
  const fireHaptic = (tier: 'far' | 'mid' | 'near' | null) => {
    if (!tier || tier === 'far') return;
    const now = Date.now();
    if (now - lastHapticAtRef.current < HAPTIC_COOLDOWN_MS) return;
    lastHapticAtRef.current = now;
    // Pattern is an array of alternating wait/vibrate durations (ms).
    // [waitBeforeStart, vibrate, pause, vibrate, ...]
    if (tier === 'near') {
      // Sharp double-pulse — "Stop / move now".
      Vibration.vibrate([0, 80, 100, 80]);
    } else {
      // Single softer pulse — "Heads up".
      Vibration.vibrate([0, 60]);
    }
  };

  // TEMPORARY DIAGNOSTIC: log once every 2s what we're detecting and
  // whether any are colliding with the trapezoid. Remove once collision
  // routing is confirmed working.
  const lastDebugLogAtRef = React.useRef(0);

  const handleDetections = useCallback((d: Detection[]) => {
    const now = Date.now();
    if (now - lastDetectionUiUpdateRef.current >= DETECTION_UI_INTERVAL_MS) {
      lastDetectionUiUpdateRef.current = now;
      setDetections(d);
    }
    const newInstruction = engineRef.current.generateInstruction(d);
    if (newInstruction) {
      setInstruction(newInstruction);
      const tier = engineRef.current.getLastTier();
      if (!isWalkthroughActive) {
        TTSService.speak(newInstruction, tier === 'near' ? 'critical' : 'normal');
      }
    }

    // Drive continuous haptic feedback independently of the rate-limited instruction pipeline.
    // This ensures that even when the user is standing still and the instruction returns null
    // (due to repeat suppression), haptics will continue to pulse if an object is in the zone.
    const activePathTier = engineRef.current.getCurrentPathTier(d as any);
    if (activePathTier && !isWalkthroughActive) {
      fireHaptic(activePathTier);
    }

    // Debug snapshot every 2 sec
    if (now - lastDebugLogAtRef.current >= 2000) {
      lastDebugLogAtRef.current = now;
      const top = d.slice(0, 3).map(det => ({
        c: det.className,
        s: det.score.toFixed(2),
        bb: `[${det.x1.toFixed(2)},${det.y1.toFixed(2)},${det.x2.toFixed(2)},${det.y2.toFixed(2)}]`,
        coll: engineRef.current.checkCollision(det),
      }));
      console.log('[DETECT]', JSON.stringify(top));
    }
  }, [isWalkthroughActive]);

  const { modelState, processFrame, detectionsShared } = useObjectDetection(handleDetections);

  // ✅ Frame processor on worklet thread.
  // 5 fps target × FRAME_SKIP=2 = ~2.5 inferences/sec. This is the
  // proven-working rate that doesn't thermal-throttle the SoC, doesn't
  // starve the UI thread, and doesn't pile up bridge calls. Previous
  // values (12 fps) seemed reasonable on paper but caused Android lag
  // because TFLite + camera preview + SVG overlay + TTS calls together
  // exceed what the Snapdragon 732G can sustain without throttling.
  // DON'T raise this without a sustained-thermal test on the target device.
  const frameProcessor = useFrameProcessor(
    (frame) => {
      'worklet';
      runAtTargetFps(5, () => {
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
        if (!isWalkthroughActive) {
          TTSService.speak(`Navigation started. ${distStr} Please keep your camera straight.`);
        }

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

        // Subscribe to the SHARED LocationService event stream instead of
        // creating a second watchPosition. Avoids two GPS watchers running
        // simultaneously (which doubled callback overhead and battery drain).
        // The subscription is captured below inside locationSubRef so we
        // can remove it in cleanup.
        locationSubRef.current = DeviceEventEmitter.addListener(
          'onLocationUpdate',
          (loc: { latitude: number; longitude: number }) => {
            const { latitude, longitude } = loc;

            // 1. Distance to destination → ref always updated, UI state
            //    only every 2 s. This is the key fix: re-rendering the
            //    Camera + frame processor at GPS rate (~1 Hz) was killing
            //    the camera screen FPS.
            const remainingKm = calculateDistance(
              latitude, longitude,
              params.end.latitude, params.end.longitude,
            );
            latestDistanceRef.current = remainingKm;
            const now = Date.now();
            if (now - lastDistanceUiUpdateRef.current >= 2000) {
              lastDistanceUiUpdateRef.current = now;
              setCurrentDistance(remainingKm);
            }

            if (arrivedRef.current) return;

            // Arrival: within ~15 m of the destination.
            if (remainingKm < 0.015) {
              arrivedRef.current = true;
              setCurrentDistance(remainingKm); // force UI update on arrival
              TTSService.speak('You have arrived at your destination.');
              return;
            }

            // 2. Heading from motion ring buffer.
            const positions = recentPositionsRef.current;
            positions.push({ lat: latitude, lon: longitude });
            if (positions.length > 4) positions.shift();
            if (positions.length < 2) return;
            const oldest = positions[0];
            const movedKm = calculateDistance(
              oldest.lat, oldest.lon, latitude, longitude,
            );
            if (movedKm < 0.005) return; // not enough movement to estimate heading
            const heading = bearingBetween(
              oldest.lat, oldest.lon, latitude, longitude,
            );

            // 3. Bearing target: ahead on route, or straight to destination.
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

            // 4. Throttle path guidance to once every 8 s.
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
          }
        );
      } else {
        if (!isWalkthroughActive) {
          TTSService.speak('Navigation started. Keep your camera pointed forward.');
        }
      }
    };

    init();

    return () => {
      if (locationSubRef.current) {
        locationSubRef.current.remove();
        locationSubRef.current = null;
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
          format={format}
          fps={30}
          videoHdr={false}
          lowLightBoost={false}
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