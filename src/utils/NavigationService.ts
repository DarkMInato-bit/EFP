import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

/**
 * Navigate to a specific route with optional params
 * @param name The name of the route to navigate to
 * @param params Optional parameters for the route
 */
export function navigate(name: string, params?: any) {
  if (navigationRef.isReady()) {
    // @ts-ignore - navigationRef.navigate type is complex
    navigationRef.navigate(name, params);
  } else {
    console.warn('NavigationService: Attempted to navigate before navigation container was ready.');
  }
}

/**
 * Go back to the previous screen
 */
export function goBack() {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  }
}
/**
 * Reset the navigation stack to a specific route
 * @param name The name of the route to reset to
 */
export function reset(name: string) {
  if (navigationRef.isReady()) {
    navigationRef.reset({
      index: 0,
      routes: [{ name }],
    });
  }
}