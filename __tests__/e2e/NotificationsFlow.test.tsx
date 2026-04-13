import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../App';
import TTSService from '../../src/utils/TTSService';
import * as userDatabase from '../../src/database/userDatabase';

// Mock TTSService
jest.mock('../../src/utils/TTSService', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

// Mock user session and database
jest.mock('../../src/database/userDatabase', () => ({
  getSessionEmail: jest.fn(() => Promise.resolve('test@example.com')),
  findUserByEmail: jest.fn(() => Promise.resolve({ fullname: 'Test User', email: 'test@example.com' })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve('true')),
  setMetadata: jest.fn(),
  getNotifications: jest.fn(() => Promise.resolve([
    { id: 1, title: 'Welcome Alert', message: 'You have joined See Beyond Sight!', time: '1m ago', icon: 'notifications', color: '#ff00ff', is_read: 0 }
  ])),
  saveNotification: jest.fn(),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
}));

// Helper for double press
const doublePress = (element: any) => {
  fireEvent.press(element);
  fireEvent.press(element);
};

describe('Automation: Notifications Flow', () => {
  test('Scenario 8: Verify Notifications Loading', async () => {
    // 1. Render App
    render(<App />);

    // 2. Wait for Dashboard
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy(), { timeout: 15000 });

    // 3. Navigate to Profile Tab
    const profileTab = screen.getByText('Profile');
    fireEvent.press(profileTab);

    // 4. Click Notifications button (double press)
    await waitFor(() => expect(screen.getByText(/Account Settings/i)).toBeTruthy());
    const notificationsBtn = screen.getByLabelText(/Notifications/i);
    doublePress(notificationsBtn);

    // 5. Verify Notifications content
    await waitFor(() => expect(screen.getByText(/Welcome Alert/i)).toBeTruthy());
    expect(screen.getByText(/You have joined See Beyond Sight/i)).toBeTruthy();
  });
});
