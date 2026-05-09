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

describe('Unit Testing: Data (TC-08)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue('test@example.com');
  });

  test('TC-08: Check trip history list', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());

    fireEvent.press(screen.getByText('History'));
    
    await waitFor(() => expect(screen.getByText(/Central Park/i)).toBeTruthy());
    expect(screen.getByText(/Oct 10, 2023/i)).toBeTruthy();
  });
});
