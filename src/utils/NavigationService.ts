import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();
export function navigate(name: string, params?: any) {
  if (navigationRef.isReady()) {
    // @ts-ignore - navigationRef.navigate type is complex
    navigationRef.navigate(name, params);
  } else {
    console.warn('NavigationService: Attempted to navigate before navigation container was ready.');
  }
}

export function goBack() {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  }
}
export function reset(name: string) {
  if (navigationRef.isReady()) {
    navigationRef.reset({
      index: 0,
      routes: [{ name }],
    });
  }
}