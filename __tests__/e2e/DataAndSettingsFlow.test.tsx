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
  getTrips: jest.fn(() => Promise.resolve([
    { id: 1, location: 'Central Park', date: 'Oct 10, 2023', time: '14:30', distance: '2.5' }
  ])),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 1, distance: 2.5 })),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve(null)),
}));

describe('Automation: Data and Settings Flow', () => {
  test('Scenario 5: Verify History and Profile Data', async () => {
    // 1. Render App
    render(<App />);

    // 2. Wait for Dashboard
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy(), { timeout: 15000 });

    // 3. Navigate to History Tab
    const historyTab = screen.getByText('History');
    fireEvent.press(historyTab);

    // 4. Verify History content
    // Look for the "Navigation Log" subtitle to confirm we are on the history screen
    await waitFor(() => expect(screen.getByText(/Navigation Log/i)).toBeTruthy());
    expect(screen.getByText(/Central Park/i)).toBeTruthy();
    expect(screen.getByText(/2.5/i)).toBeTruthy();

    // 5. Navigate to Profile Tab
    const profileTab = screen.getByText('Profile');
    fireEvent.press(profileTab);

    // 6. Verify Profile content and Stats
    await waitFor(() => expect(screen.getByText(/Account Settings/i)).toBeTruthy());
    expect(screen.getByText(/Test User/i)).toBeTruthy();
    expect(screen.getByText(/Trips Total/i)).toBeTruthy();
    
    // Check stats values (might be multiple matching '1' or '2.5', so we just check they exist)
    expect(screen.getAllByText(/1/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2.5/i).length).toBeGreaterThan(0);
  });
});
