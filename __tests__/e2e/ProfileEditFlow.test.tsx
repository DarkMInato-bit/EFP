import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import App from '../../App';
import TTSService from '../../src/utils/TTSService';
import { Alert } from 'react-native';
import * as userDatabase from '../../src/database/userDatabase';

// Mock TTSService
jest.mock('../../src/utils/TTSService', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

// Mock user session and database
jest.mock('../../src/database/userDatabase', () => ({
  getSessionEmail: jest.fn(() => Promise.resolve('test@example.com')),
  findUserByEmail: jest.fn(() => Promise.resolve({ fullname: 'Old Name', email: 'test@example.com', password: 'oldpassword' })),
  getRecentTrips: jest.fn(() => Promise.resolve([])),
  initTripsTable: jest.fn(),
  initUserTable: jest.fn(),
  initSessionTable: jest.fn(),
  initNotificationsTable: jest.fn(),
  initMetadataTable: jest.fn(),
  getMetadata: jest.fn(() => Promise.resolve('true')),
  getUserStats: jest.fn(() => Promise.resolve({ trips: 0, distance: 0 })),
  updateUser: jest.fn(),
}));

// Helper for double press
const doublePress = (element: any) => {
  fireEvent.press(element);
  fireEvent.press(element);
};

describe('Automation: Profile Edit Flow', () => {
  test('Scenario 9: Successfully Update Profile Name', async () => {
    // 1. Setup mocks
    (userDatabase.updateUser as jest.Mock).mockResolvedValue(true);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons.length > 0 && buttons[0].onPress) {
        buttons[0].onPress();
      }
    });

    // 2. Render App
    render(<App />);

    // 3. Wait for Dashboard and navigate to Profile
    await waitFor(() => expect(screen.getByText(/Dashboard/i)).toBeTruthy(), { timeout: 15000 });
    const profileTab = screen.getByText('Profile');
    fireEvent.press(profileTab);

    // 4. Click Personal Info button (double press)
    await waitFor(() => expect(screen.getByText(/Account Settings/i)).toBeTruthy());
    const editProfileBtn = screen.getByLabelText(/Personal Info/i);
    doublePress(editProfileBtn);

    // 5. Verify Edit Profile screen and change name
    await waitFor(() => expect(screen.getByText(/Edit Profile/i)).toBeTruthy());
    const nameInput = screen.getByPlaceholderText(/Enter your name/i);
    
    // Check initial value
    expect(nameInput.props.value).toBe('Old Name');
    
    fireEvent.changeText(nameInput, 'New Name');

    // 6. Save changes (double press)
    const saveBtn = screen.getByLabelText(/Save Changes/i);
    doublePress(saveBtn);

    // 7. Verify we are back on Profile Screen (waiting for specific profile text is best)
    // We mock findUserByEmail to return the NEW name after it would have been called again on focus
    (userDatabase.findUserByEmail as jest.Mock).mockResolvedValue({ fullname: 'New Name', email: 'test@example.com' });
    
    await waitFor(() => expect(screen.getByText(/Account Settings/i)).toBeTruthy());
    await waitFor(() => expect(screen.getByText(/New Name/i)).toBeTruthy());
    
    alertSpy.mockRestore();
  });
});
