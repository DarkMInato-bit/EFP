import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../../App';
import * as userDatabase from '../../../src/database/userDatabase';
import TTSService from '../../../src/utils/TTSService';

// Mock userDatabase
jest.mock('../../../src/database/userDatabase', () => ({
  validateUser: jest.fn(),
  setSession: jest.fn(),
  getSessionEmail: jest.fn(),
  findUserByEmail: jest.fn(),
  clearSession: jest.fn(),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve('true')),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  getNotifications: jest.fn(() => Promise.resolve([])),
}));

// Mock TTSService
jest.mock('../../../src/utils/TTSService', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
  isSpeaking: jest.fn(() => false),
}));

jest.setTimeout(30000);

describe('Unit Testing: Final Utils (TC-10)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockResolvedValue('test@example.com');
  });

  test('TC-10: Check TTS output - Accessibility Feedback', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy());

    const assistantButton = screen.getByLabelText(/Start Assistant/i);
    fireEvent.press(assistantButton); 

    expect(TTSService.speak).toHaveBeenCalledWith('Start Assistant');
  });
});
