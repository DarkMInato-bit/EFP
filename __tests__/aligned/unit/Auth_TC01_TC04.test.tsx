import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../../App';
import * as userDatabase from '../../../src/database/userDatabase';
import { Alert } from 'react-native';

// Mock userDatabase
jest.mock('../../../src/database/userDatabase', () => ({
  validateUser: jest.fn(),
  setSession: jest.fn(),
  getSessionEmail: jest.fn(),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  createUser: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve(null)),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  getNotifications: jest.fn(() => Promise.resolve([])),
}));

describe('Unit Testing: Authentication (TC-01 to TC-04)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue(null);
    (userDatabase.getMetadata as jest.Mock).mockImplementation((id, key) => {
      if (key === 'hasSeenPermissions') return Promise.resolve('true');
      return Promise.resolve(null);
    });
  });

  test('TC-01: Check login page - Success', async () => {
    (userDatabase.validateUser as jest.Mock).mockResolvedValue({ email: 'test@example.com', fullname: 'Test User' });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[0].onPress) buttons[0].onPress();
    });

    render(<App />);
    await waitFor(() => expect(screen.getByText(/Sign in to continue/i)).toBeTruthy());

    fireEvent.changeText(screen.getByPlaceholderText(/Enter Your Email/i), 'test@example.com');
    fireEvent.changeText(screen.getByPlaceholderText(/Your password/i), 'password123');

    fireEvent.press(screen.getByLabelText(/Sign In/i));

    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());
    alertSpy.mockRestore();
  });

  test('TC-02: Check login failure - Invalid Credentials', async () => {
    (userDatabase.validateUser as jest.Mock).mockResolvedValue(null);
    const alertSpy = jest.spyOn(Alert, 'alert');

    render(<App />);
    await waitFor(() => expect(screen.getByText(/Sign in to continue/i)).toBeTruthy());

    fireEvent.changeText(screen.getByPlaceholderText(/Enter Your Email/i), 'wrong@example.com');
    fireEvent.changeText(screen.getByPlaceholderText(/Your password/i), 'wrongpass');

    fireEvent.press(screen.getByLabelText(/Sign In/i));

    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Sign in failed', 'Invalid email or password.'));
    alertSpy.mockRestore();
  });

  test('TC-03: Check registration - Create Account', async () => {
    (userDatabase.createUser as jest.Mock).mockResolvedValue({ email: 'new@example.com', fullname: 'New User' });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[0].onPress) buttons[0].onPress();
    });

    render(<App />);
    await waitFor(() => expect(screen.getByText(/Sign in to continue/i)).toBeTruthy());

    fireEvent.press(screen.getByText(/Sign up/i));
    await waitFor(() => expect(screen.getByText(/Create Account/i)).toBeTruthy());

    // Select profile type - UserSelectionScreen labels: "Blind", "Low Vision", "Blurred Vision"
    fireEvent.press(screen.getByText(/None \(tap to select\)/i));
    await waitFor(() => expect(screen.getByText(/Please select your/i)).toBeTruthy());
    fireEvent.press(screen.getByLabelText(/^Blind$/i));
    fireEvent.press(screen.getByLabelText(/Continue/i));

    await waitFor(() => expect(screen.queryByText(/Create Account/i)).toBeTruthy());

    fireEvent.changeText(screen.getByPlaceholderText(/Full name/i), 'New User');
    fireEvent.changeText(screen.getByPlaceholderText(/^Email$/i), 'new@example.com');
    fireEvent.changeText(screen.getByPlaceholderText(/Your password/i), 'password123');

    fireEvent.press(screen.getByLabelText(/^Sign Up$/i));

    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Success', 'Your account has been created.', expect.any(Array)));
    alertSpy.mockRestore();
  });

  test('TC-04: Check password toggle - Visibility', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByPlaceholderText(/Your password/i)).toBeTruthy());

    const passwordInput = screen.getByPlaceholderText(/Your password/i);
    const toggleBtn = screen.getByLabelText(/Show Password/i);

    expect(passwordInput.props.secureTextEntry).toBe(true);

    fireEvent.press(toggleBtn);
    await waitFor(() => expect(passwordInput.props.secureTextEntry).toBe(false));

    fireEvent.press(toggleBtn);
    await waitFor(() => expect(passwordInput.props.secureTextEntry).toBe(true));
  });
});
