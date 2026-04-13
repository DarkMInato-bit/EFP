import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../App';
import TTSService from '../../src/utils/TTSService';
import { Alert } from 'react-native';

// Mock TTSService to avoid actual sound
jest.mock('../../src/utils/TTSService', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

// Helper to simulate double tap for AccessibleButton
const doublePress = (element: any) => {
  fireEvent.press(element);
  fireEvent.press(element);
};

describe('Automation: Onboarding Flow', () => {
  test('Scenario 1: Successful navigation from Splash to Sign Up', async () => {
    render(<App />);

    // 1. Splash Screen
    // Splash screen automatically transitions to Intro after initialization
    // We wait for the Intro screen text
    await waitFor(() => expect(screen.getByText(/Empowering/i)).toBeTruthy(), { timeout: 15000 });

    // 2. Intro Screen (Click "Get Started")
    // AccessibleButton requires double tap
    const getStartedButton = screen.getByLabelText(/Get Started/i);
    doublePress(getStartedButton);

    // 3. Permission Screens (Location -> Camera -> Microphone)
    // We expect "Enable Location" first
    await waitFor(() => expect(screen.getByText("Enable Location")).toBeTruthy());
    doublePress(screen.getByLabelText(/Allow Access/i));

    // Then "Camera Access"
    await waitFor(() => expect(screen.getByText("Camera Access")).toBeTruthy());
    doublePress(screen.getByLabelText(/Allow Camera/i));

    // Then "Voice Recognition"
    await waitFor(() => expect(screen.getByText("Voice Recognition")).toBeTruthy());
    doublePress(screen.getByLabelText(/Enable Microphone/i));

    // 4. User Selection Screen
    await waitFor(() => expect(screen.getByText(/Customize Your Guidance/i)).toBeTruthy(), { timeout: 10000 });
    
    // Select "Blind" (which is default but let's press it anyway)
    doublePress(screen.getByLabelText(/Blind/i));
    
    // Click Continue
    doublePress(screen.getByLabelText(/Continue/i));

    // 5. Sign Up Screen
    await waitFor(() => expect(screen.getByPlaceholderText(/Full name/i)).toBeTruthy());
    
    fireEvent.changeText(screen.getByPlaceholderText(/Full name/i), 'John Doe');
    fireEvent.changeText(screen.getByPlaceholderText(/Email/i), 'john@example.com');
    fireEvent.changeText(screen.getByPlaceholderText(/Your password/i), 'Password123!');
    
    // Double press Sign Up
    const signUpButton = screen.getByLabelText(/Sign Up/i);
    doublePress(signUpButton);

    // 6. Verify transition / success
    // handleSignUp shows an Alert on success
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith(
      "Success",
      "Your account has been created.",
      expect.any(Array)
    ));

    // Verify voice feedback happened at some point
    expect(TTSService.speak).toHaveBeenCalled();
  });
});
