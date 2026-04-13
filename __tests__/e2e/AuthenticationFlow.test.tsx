import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../App';
import TTSService from '../../src/utils/TTSService';
import { Alert } from 'react-native';
import * as userDatabase from '../../src/database/userDatabase';

// Mock TTSService
jest.mock('../../src/utils/TTSService', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

// Mock userDatabase
jest.mock('../../src/database/userDatabase', () => ({
  validateUser: jest.fn(),
  setSession: jest.fn(),
  getSessionEmail: jest.fn(),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve(null)),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  getNotifications: jest.fn(() => Promise.resolve([])),
}));

// Helper for double press
const doublePress = (element: any) => {
  fireEvent.press(element);
  fireEvent.press(element);
};

describe('Automation: Authentication Flow', () => {
  test('Scenario 2: Successful Sign In', async () => {
    // 1. Setup mocks
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue(null);
    (userDatabase.getMetadata as jest.Mock).mockImplementation((id, key) => {
      if (key === 'hasSeenPermissions') return Promise.resolve('true');
      return Promise.resolve(null);
    });
    (userDatabase.validateUser as jest.Mock).mockResolvedValue({
      email: 'test@example.com',
      fullname: 'Test User'
    });
    (userDatabase.setSession as jest.Mock).mockResolvedValue(true);

    // Mock Alert.alert to automatically call onPress
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons.length > 0 && buttons[0].onPress) {
        buttons[0].onPress();
      }
    });

    // 2. Render App
    render(<App />);

    // 3. Verify we reached Sign In Screen (skipped Splash/Onboarding due to mocks)
    await waitFor(() => expect(screen.getByText(/Sign in to continue/i)).toBeTruthy(), { timeout: 15000 });

    // 4. Input credentials
    const emailInput = screen.getByPlaceholderText(/Enter Your Email/i);
    const passwordInput = screen.getByPlaceholderText(/Your password/i);
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');

    // 5. Press Sign In (double press)
    const signInButton = screen.getByLabelText(/Sign In/i);
    doublePress(signInButton);

    // 6. Verify navigation to Dashboard
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());
    
    alertSpy.mockRestore();
  });
});
