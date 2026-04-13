import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigatorScreenParams } from '@react-navigation/native';
import SplashScreen from '../screens/onboarding/SplashScreen';
import IntroScreen from '../screens/onboarding/IntroScreen';
import UserSelectionScreen from '../screens/auth/UserSelectionScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import SignInScreen from '../screens/auth/SignInScreen';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import EditProfileScreen from '../screens/main/EditProfileScreen';
import PermissionCameraScreen from '../screens/permissions/PermissionCamerScreen';
import PermissionLocationScreen from '../screens/permissions/PermissionLocationScreen';
import PermissionMicrophoneScreen from '../screens/permissions/PermissionMicrophoneScreen';
import MainTabNavigator, { MainTabParamList } from './MainTabNavigator';
import NotificationsScreen from '../screens/main/NotificationsScreen';

export type RootStackParamList = {
  Splash: undefined;
  Intro: undefined;
  UserSelection: {
    from?: string;
    fullname?: string;
    email?: string;
    password?: string;
    userType?: string;
  };
  SignUp: {
    fullname?: string;
    email?: string;
    password?: string;
    userType?: string;
  };
  SignIn: undefined;
  ResetPassword: undefined;
  PermissionLocation: undefined;
  PermissionCamera: undefined;
  PermissionMicrophone: undefined;
  EditProfile: undefined;
  Notifications: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => (
  <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Splash" component={SplashScreen} />
    <Stack.Screen name="Intro" component={IntroScreen} />
    <Stack.Screen name="UserSelection" component={UserSelectionScreen} />
    <Stack.Screen name="SignUp" component={SignUpScreen} />
    <Stack.Screen name="SignIn" component={SignInScreen} />
    <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    <Stack.Screen name="PermissionLocation" component={PermissionLocationScreen} />
    <Stack.Screen name="PermissionCamera" component={PermissionCameraScreen} />
    <Stack.Screen name="PermissionMicrophone" component={PermissionMicrophoneScreen} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="Main" component={MainTabNavigator} />
  </Stack.Navigator>
);

export default AppNavigator;