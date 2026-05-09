import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../../App';
import * as userDatabase from '../../../src/database/userDatabase';

// Mock userDatabase
jest.mock('../../../src/database/userDatabase', () => ({
  validateUser: jest.fn(),
  setSession: jest.fn(),
  getSessionEmail: jest.fn(),
  findUserByEmail: jest.fn(),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve('true')),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 5, distance: 12.5 })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  getTrips: jest.fn(() => Promise.resolve([
    { id: 1, location: 'Central Park', date: 'Oct 10, 2023', time: '14:30', distance: '2.5' }
  ])),
  getNotifications: jest.fn(() => Promise.resolve([])),
}));

describe('Unit Testing: Navigation (TC-06)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue('test@example.com');
  });

  test('TC-06: Check assistant navigation', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());

    const assistantButton = screen.getByLabelText(/Start Assistant/i);
    fireEvent.press(assistantButton);

    await waitFor(() => expect(screen.getByText(/Navigation Started/i)).toBeTruthy());
  });
});
