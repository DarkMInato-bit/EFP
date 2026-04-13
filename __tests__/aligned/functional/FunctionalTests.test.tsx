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
  findUserByEmail: jest.fn(),
  updateUser: jest.fn(),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve('true')),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  getNotifications: jest.fn(() => Promise.resolve([
    { id: 1, title: 'Alert 1', message: 'Test message', time: 'Now', icon: 'notifications', color: 'red', is_read: 0 }
  ])),
}));

describe('Functional Testing: Main Modules (TC-FNC)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue('test@example.com');
  });

  test('TC-FNC-001: Home Screen Open - Look for Recent History', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());

    // Check for "Recent History" section title
    expect(screen.getByText(/Recent History/i)).toBeTruthy();
    expect(screen.getByText(/No recent trips found/i)).toBeTruthy();
  });

  test('TC-FNC-003: Profile Editing - Change name to "Blind Runner"', async () => {
    (userDatabase.findUserByEmail as jest.Mock).mockResolvedValue({ fullname: 'Old Name', email: 'test@example.com', password: 'password123' });
    (userDatabase.updateUser as jest.Mock).mockResolvedValue(true);

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[0].onPress) buttons[0].onPress();
    });

    render(<App />);
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());

    fireEvent.press(screen.getByText('Profile'));
    await waitFor(() => expect(screen.getByText(/Personal Info/i)).toBeTruthy());

    fireEvent.press(screen.getByLabelText(/Personal Info/i));
    await waitFor(() => expect(screen.getByText(/Edit Profile/i)).toBeTruthy());

    const nameInput = screen.getByPlaceholderText(/Enter your name/i);
    fireEvent.changeText(nameInput, 'Blind Runner');

    fireEvent.press(screen.getByLabelText(/Save Changes/i));

    expect(userDatabase.updateUser).toHaveBeenCalledWith('test@example.com', expect.objectContaining({ fullname: 'Blind Runner' }));
    alertSpy.mockRestore();
  });

  test('TC-FNC-005: Notification List - Verify Alert Display', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());

    fireEvent.press(screen.getByText('Profile'));
    await waitFor(() => expect(screen.getByText(/Notifications/i)).toBeTruthy());

    fireEvent.press(screen.getByLabelText(/Notifications/i));
    await waitFor(() => expect(screen.getByText(/Alert 1/i)).toBeTruthy());
    expect(screen.getByText(/Test message/i)).toBeTruthy();
  });
});
