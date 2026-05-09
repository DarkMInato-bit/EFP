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

describe('Unit Testing: Authentication (TC-02)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue(null);
    (userDatabase.getMetadata as jest.Mock).mockImplementation((id, key) => {
      if (key === 'hasSeenPermissions') return Promise.resolve('true');
      return Promise.resolve(null);
    });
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
});