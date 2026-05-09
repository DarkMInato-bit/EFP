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

describe('Unit Testing: Authentication (TC-04)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue(null);
    (userDatabase.getMetadata as jest.Mock).mockImplementation((id, key) => {
      if (key === 'hasSeenPermissions') return Promise.resolve('true');
      return Promise.resolve(null);
    });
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