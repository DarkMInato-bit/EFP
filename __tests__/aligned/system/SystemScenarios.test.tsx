import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert, DeviceEventEmitter } from 'react-native';
import App from '../../../App';
import * as userDatabase from '../../../src/database/userDatabase';

// Mock userDatabase
jest.mock('../../../src/database/userDatabase', () => ({
  validateUser: jest.fn(),
  setSession: jest.fn(),
  getSessionEmail: jest.fn(),
  findUserByEmail: jest.fn(),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  saveNotification: jest.fn(),
  getNotifications: jest.fn(() => Promise.resolve([])),
  setMetadata: jest.fn(),
  createUser: jest.fn(),
}));

jest.setTimeout(40000);

describe('System Testing: End-to-End Scenarios', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Scenario 1: User Onboarding and Initial Setup', async () => {
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue(null);
    (userDatabase.getMetadata as jest.Mock).mockResolvedValue(null); // Haven't seen onboarding
    
    render(<App />);
    
    // 1. Splash to Intro
    await waitFor(() => expect(screen.getByText(/Welcome to/i)).toBeTruthy(), { timeout: 20000 });
    fireEvent.press(screen.getByLabelText(/Get Started/i));

    // 2. Permissions Flow
    await waitFor(() => expect(screen.getAllByText(/Enable Location/i).length).toBeGreaterThan(0));
    fireEvent.press(screen.getByLabelText(/Allow Access/i));

    await waitFor(() => expect(screen.getAllByText(/Camera Access/i).length).toBeGreaterThan(0));
    fireEvent.press(screen.getByLabelText(/Allow Camera/i));

    await waitFor(() => expect(screen.getAllByText(/Microphone Access/i).length).toBeGreaterThan(0));
    fireEvent.press(screen.getByLabelText(/Enable Microphone/i));

    // 4. User Selection
    await waitFor(() => expect(screen.getByText(/Customize Your/i)).toBeTruthy());
    fireEvent.press(screen.getByLabelText(/^Blind$/i));
    fireEvent.press(screen.getByLabelText(/Continue/i));

    // 5. Sign Up on Create Account Screen
    await waitFor(() => expect(screen.getByText(/Create Account/i)).toBeTruthy());
    fireEvent.changeText(screen.getByPlaceholderText(/Full name/i), 'New System User');
    fireEvent.changeText(screen.getByPlaceholderText(/^Email$/i), 'system@example.com');
    fireEvent.changeText(screen.getByPlaceholderText(/Your password/i), 'password123');
    
    (userDatabase.createUser as jest.Mock).mockResolvedValue({ email: 'system@example.com', fullname: 'New System User' });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
        if (buttons && buttons[0].onPress) buttons[0].onPress();
    });

    fireEvent.press(screen.getByLabelText(/^Sign Up$/i));

    // 6. Redirected to Sign In after Account Creation
    await waitFor(() => expect(screen.getByText(/Sign in to continue/i)).toBeTruthy(), { timeout: 15000 });

    // 7. Perform Sign In
    fireEvent.changeText(screen.getByPlaceholderText(/Enter Your Email/i), 'system@example.com');
    fireEvent.changeText(screen.getByPlaceholderText(/Your password/i), 'password123');
    (userDatabase.validateUser as jest.Mock).mockResolvedValue({ email: 'system@example.com', fullname: 'New System User' });
    
    // Clicking Sign In will trigger the Welcome alert mock and navigate to Dashboard immediately
    fireEvent.press(screen.getByLabelText(/Sign In/i));

    // 8. Final Landing on Dashboard
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy(), { timeout: 20000 });
    alertSpy.mockRestore();
  }, 80000);

  test('Scenario 3: Voice-Activated Navigation', async () => {
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue('test@example.com');
    (userDatabase.getMetadata as jest.Mock).mockResolvedValue('true');
    
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());

    // Simulate voice command "guided map"
    DeviceEventEmitter.emit('onVoiceCommand', 'show me the guided map');

    // Verify transition to Map Tab
    await waitFor(() => expect(screen.getByText(/Start Navigation/i)).toBeTruthy());
  });
});
