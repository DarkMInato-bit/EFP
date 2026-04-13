import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../App';
import TTSService from '../../src/utils/TTSService';

// Mock TTSService
jest.mock('../../src/utils/TTSService', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

// Mock user session
jest.mock('../../src/database/userDatabase', () => ({
  getSessionEmail: jest.fn(() => Promise.resolve('test@example.com')),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve(null)),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
}));

// Helper for double press
const doublePress = (element: any) => {
  fireEvent.press(element);
  fireEvent.press(element);
};

describe('Automation: Guided Map Flow', () => {
  test('Scenario 4: Navigate to Guided Map and Verify UI', async () => {
    // 1. Render App
    render(<App />);

    // 2. Wait for Dashboard
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy(), { timeout: 15000 });

    // 3. Click "Guided Map" (double press)
    const mapButton = screen.getByLabelText(/Guided Map/i);
    doublePress(mapButton);

    // 4. Verify Map Screen UI
    await waitFor(() => expect(screen.getByLabelText(/Tap to select start point/i)).toBeTruthy());
    expect(screen.getByLabelText(/Tap to select destination/i)).toBeTruthy();
    expect(screen.getByLabelText(/Start Navigation/i)).toBeTruthy();

    // 5. Verify voice feedback for Map Screen
    expect(TTSService.speak).toHaveBeenCalledWith(expect.stringContaining('Map Screen'));
  });
});
