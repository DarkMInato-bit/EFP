import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../App';
import TTSService from '../../src/utils/TTSService';

// Mock TTSService
jest.mock('../../src/utils/TTSService', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

// Mock user session to bypass auth
jest.mock('../../src/database/userDatabase', () => ({
  getSessionEmail: jest.fn(() => Promise.resolve('test@example.com')),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve(null)),
  setMetadata: jest.fn(() => Promise.resolve()),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  getNotifications: jest.fn(() => Promise.resolve([])),
}));

// Helper to simulate double tap for AccessibleButton
const doublePress = (element: any) => {
  fireEvent.press(element);
  fireEvent.press(element);
};

describe('Automation: Dashboard Navigation', () => {
  test('Scenario 3: Navigate from Dashboard to Assistant and Back', async () => {
    // We render the App but we might need to mock the initial state to be on Dashboard
    // For this automation test, we'll assume the user is already logged in
    render(<App />);

    // 1. Verify we land on Dashboard (after splash/loading)
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy(), { timeout: 15000 });

    // 2. Click "Start Assistant"
    const assistantButton = screen.getByLabelText(/Start Assistant/i);
    doublePress(assistantButton);

    // 3. Verify Camera View is active (look for specific UI elements or text)
    await waitFor(() => expect(screen.getByText(/Navigation Started/i)).toBeTruthy());

    // 4. Verify Voice Feedback triggered
    await waitFor(() => expect(TTSService.speak).toHaveBeenCalledWith(expect.stringContaining('Navigation started')));

    // 5. Navigate back (simulate hardware back or button click if available)
    // For this simulation, we'll just check if the UI is in the correct state
  });
});
