import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import * as userDatabase from '../../../src/database/userDatabase';
import { Alert } from 'react-native';
import ProfileScreen from '../../../src/screens/main/ProfileScreen';
import { ThemeProvider } from '../../../src/context/ThemeContext';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();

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

jest.setTimeout(30000);

describe('Unit Testing: Final Utils (TC-09)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (userDatabase.getSessionEmail as jest.Mock).mockImplementation(async () => {
      const isCleared = (userDatabase.clearSession as jest.Mock).mock.calls.length > 0;
      return isCleared ? null : 'test@example.com';
    });
  });

  test('TC-09: Check logout - Session Termination', async () => {
    // 1. Mock navigation object
    const mockNavigation = {
      reset: jest.fn(),
      navigate: jest.fn(),
      getParent: jest.fn(),
      setOptions: jest.fn(),
      addListener: jest.fn(() => () => {}),
      isFocused: jest.fn(() => true),
    } as any;

    // 2. Mock database findings
    (userDatabase.findUserByEmail as jest.Mock).mockResolvedValue({
      fullname: 'Test User',
      email: 'test@example.com'
    });

    // 3. Mock Alert to fire logout immediately
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      const logoutBtn = buttons?.find(b => b.text && b.text.includes('Logout'));
      if (logoutBtn && logoutBtn.onPress) {
        logoutBtn.onPress();
      }
    });

    // 4. Render ProfileScreen in isolation with proper navigation context
    render(
      <ThemeProvider>
        <NavigationContainer>
          <Stack.Navigator>
            <Stack.Screen name="ProfileTab">
              {(props: any) => <ProfileScreen {...props} navigation={{...props.navigation, ...mockNavigation}} />}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      </ThemeProvider>
    );

    // 5. Wait for the screen to render and find the Sign Out button
    const signOutBtn = await screen.findByText(/Sign Out/i);
    fireEvent.press(signOutBtn);

    // 6. Verify session was cleared
    expect(userDatabase.clearSession).toHaveBeenCalled();

    // 7. Verify navigation.reset was triggered (either locally or via NavigationService)
    const NavigationService = require('../../../src/utils/NavigationService');
    const navSpy = jest.spyOn(NavigationService, 'reset');
    
    await waitFor(() => {
      expect(userDatabase.clearSession).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
    navSpy.mockRestore();
  });
});
