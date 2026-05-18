import React, { createContext, useContext, useMemo, useEffect } from 'react';
import { Platform } from 'react-native';
import { useTensorflowModel, TensorflowModel } from 'react-native-fast-tflite';

interface TensorflowContextValue {
  model: TensorflowModel | undefined;
  state: 'loading' | 'error' | 'loaded';
  error?: string;
}

const TensorflowContext = createContext<TensorflowContextValue | undefined>(undefined);

export const TensorflowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const source = useMemo(() => require('../assets/models/yolov8n_float16.tflite'), []);

  // Hardware acceleration:
  // - Android: 'nnapi' is unavailable when react-native-fast-tflite picks the
  //   Play Services TFLite runtime (visible as `TFLite-in-PlayServices` in
  //   logcat) — Google removed NNAPI from that build. Asking for it silently
  //   falls back to CPU and YOLOv8n at 320x320 takes 250-400 ms per inference,
  //   which is the laggy camera feed. 'android-gpu' uses the OpenGL/Vulkan
  //   delegate, which the Play Services runtime does support.
  // - iOS: 'core-ml' is fastest on real devices (A12+). On the simulator it
  //   attaches a null delegate and the model fails to load, so we fall back
  //   to default (CPU).
  const delegate = useMemo(() => {
    // Android: 'nnapi' is unavailable in Play Services TFLite runtime
    // (Google removed it). Asking for it silently falls back to CPU,
    // which gives 250-400 ms per inference on mid-range Android AND on
    // the emulator — the laggy camera feed you saw. 'android-gpu' uses
    // OpenGL/Vulkan via the Play Services runtime; works on both real
    // devices (Adreno/Mali) and emulator (host GPU passthrough).
    if (Platform.OS === 'android') return 'android-gpu';
    return 'core-ml';
  }, []);

  const tflite = useTensorflowModel(source, delegate);

  useEffect(() => {
    if (tflite.state === 'loaded') {
      console.log('[TensorflowContext] YOLOv8 model loaded successfully.');
      console.log('[TensorflowContext] Delegate:', delegate);
      console.log('[TensorflowContext] Platform:', Platform.OS);
    } else if (tflite.state === 'error') {
      const error = (tflite as any).error;
      console.error('[TensorflowContext] Model failed to load:', error?.message);
    }
  }, [tflite.state, (tflite as any).error]);

  const value = useMemo((): TensorflowContextValue => {
    if (tflite.state === 'error') {
      const error = (tflite as any).error;
      return {
        model: undefined,
        state: 'error',
        error: error?.message,
      };
    }
    return {
      model: tflite.state === 'loaded' ? tflite.model : undefined,
      state: tflite.state,
      error: undefined,
    };
  }, [tflite]);

  return (
    <TensorflowContext.Provider value={value}>
      {children}
    </TensorflowContext.Provider>
  );
};

export const useTensorflow = () => {
  const context = useContext(TensorflowContext);
  if (context === undefined) {
    throw new Error('useTensorflow must be used within a TensorflowProvider');
  }
  return context;
};