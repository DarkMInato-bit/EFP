import { PermissionsAndroid, Platform, DeviceEventEmitter } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import TTSService from './TTSService';

export interface Location {
  latitude: number;
  longitude: number;
}

class LocationService {
  private static instance: LocationService;
  private userLocation: Location | null = null;
  private watchId: number | null = null;

  private constructor() {}

  public static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  public async init() {
    console.log('LocationService: Initializing...');
    const hasPermission = await this.requestLocationPermission();
    if (hasPermission) {
      this.startTracking();
      // Get initial position immediately with high accuracy
      Geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          this.userLocation = { latitude, longitude };
          DeviceEventEmitter.emit('onLocationUpdate', this.userLocation);
          console.log('LocationService: High accuracy position found');
        },
        (error) => {
          console.warn('LocationService high accuracy error, trying fallback:', error.message);
          // Fallback to low accuracy (network/wifi) if GPS fails or times out
          Geolocation.getCurrentPosition(
            (position) => {
              const { latitude, longitude } = position.coords;
              this.userLocation = { latitude, longitude };
              DeviceEventEmitter.emit('onLocationUpdate', this.userLocation);
              console.log('LocationService: Fallback position found');
            },
            (fallbackError) => {
              console.error('LocationService total failure:', fallbackError.message);
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 }
          );
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    } else {
      TTSService.speak('Location permission is required for navigation.');
    }
  }

  private async requestLocationPermission() {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'Eye For Blind needs your location to provide navigation guidance.',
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
  }

  private startTracking() {
    if (this.watchId !== null) return;

    this.watchId = Geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        this.userLocation = { latitude, longitude };
        DeviceEventEmitter.emit('onLocationUpdate', this.userLocation);
      },
      (error) => {
        console.error('LocationService tracking error:', error);
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 5, // Update every 5 meters for better responsiveness
        interval: 3000,
        fastestInterval: 1000,
      }
    );
  }

  public getLocation(): Location | null {
    return this.userLocation;
  }

  public stopTracking() {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }
}

export default LocationService.getInstance();
