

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
import { calculateDistance, formatDistance } from '../../utils/locationUtils';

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

  // ✅ Frame processor on worklet thread
  const frameProcessor = useFrameProcessor(
    (frame) => {
      'worklet';
      // Limit detection FPS to avoid overwhelming the device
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

        // Start watching location for real-time distance updates
        watchIdRef.current = Geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            const remaining = calculateDistance(
              latitude,
              longitude,
              params.end.latitude,
              params.end.longitude
            );
            setCurrentDistance(remaining);
          },
          (error) => console.error('Location error:', error),
          { enableHighAccuracy: true, distanceFilter: 10 }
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

        {currentDistance !== null && (
          <View style={[localStyles.distanceOverlay, { backgroundColor: colors.surface }]}>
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
    marginTop: 20,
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