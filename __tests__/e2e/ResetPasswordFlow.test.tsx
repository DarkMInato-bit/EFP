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
  getSessionEmail: jest.fn(() => Promise.resolve(null)),
  findUserByEmail: jest.fn(),
  resetPassword: jest.fn(),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn((id, key) => {
    if (key === 'hasSeenPermissions') return Promise.resolve('true');
    return Promise.resolve(null);
  }),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
}));

// Helper for double press
const doublePress = (element: any) => {
  fireEvent.press(element);
  fireEvent.press(element);
};

describe('Automation: Reset Password Flow', () => {
  test('Scenario 7: Successful Password Reset', async () => {
    // 1. Setup mocks
    (userDatabase.findUserByEmail as jest.Mock).mockResolvedValue({ email: 'test@example.com' });
    (userDatabase.resetPassword as jest.Mock).mockResolvedValue(true);

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons.length > 0 && buttons[0].onPress) {
        buttons[0].onPress();
      }
    });

    // 2. Render App (should start at SignIn due to mock)
    render(<App />);

    // 3. Wait for Sign In screen and click Forgot Password
    await waitFor(() => expect(screen.getByText(/Sign in to continue/i)).toBeTruthy(), { timeout: 15000 });
    const forgotPasswordBtn = screen.getByLabelText(/Forgot Password?/i);
    doublePress(forgotPasswordBtn);

    // 4. Verify Reset Password screen
    await waitFor(() => expect(screen.getByText(/Secure your account/i)).toBeTruthy());

    // 5. Fill fields
    const emailInput = screen.getByPlaceholderText('Email');
    const newPasswordInput = screen.getByPlaceholderText('New Password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm Password');

    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(newPasswordInput, 'newpassword123');
    fireEvent.changeText(confirmPasswordInput, 'newpassword123');

    // 6. Submit (double press)
    const submitBtn = screen.getByLabelText('Reset Password');
    doublePress(submitBtn);

    // 7. Verify we are back on Sign In
    await waitFor(() => expect(screen.getByText(/Sign in to continue/i)).toBeTruthy());
    
    alertSpy.mockRestore();
  });
});
