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
  // - 'gpu' is generally fastest for YOLO on Android.
  // - 'core-ml' is fastest on real iOS devices (A12+ chip).
  // - 'nnapi' is a stable fallback for Android but often slower than 'gpu'.
  const delegate = useMemo(() => {
    if (Platform.OS === 'android') {
      // 'nnapi' is more compatible than 'android-gpu' (especially on emulators)
      // and will still use hardware acceleration on real devices.
      return 'nnapi';
    }
    // On iOS, CoreML requires a real device. Fallback to 'default' (CPU) if it fails
    // or if testing on a simulator.
    return Platform.OS === 'ios' ? 'core-ml' : 'default';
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