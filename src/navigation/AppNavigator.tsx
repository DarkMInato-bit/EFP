// src/navigation/AppNavigator.tsx
import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import SplashScreen from "../screens/SplashScreen";
import IntroScreen from "../screens/IntroScreen";
import UserSelectionScreen from "../screens/UserSelectionScreen";
import SignUpScreen from "../screens/SignUpScreen";
import SignInScreen from "../screens/SignInScreen";
import ResetPasswordScreen from "../screens/ResetPasswordScreen";
import PermissionCameraScreen from '../screens/PermissionCamerScreen';
import PermissionLocationScreen from '../screens/PermissionLocationScreen';
import PermissionMicrophoneScreen from '../screens/PermissionMicrophoneScreen';
import HomeScreen from '../screens/HomeScreen';
import MapViewScreen from '../screens/MapViewScreen';
import NavigationScreen from '../screens/NavigationScreen';
import ProfileScreen from '../screens/ProfileScreen';

export type RootStackParamList = {
  Splash: undefined;
  Intro: undefined;
  UserSelection: { from?: string } | undefined;
  SignUp: undefined;
  SignIn: undefined;
  ResetPassword: undefined;
  PermissionLocation: undefined;
  PermissionCamera: undefined;
  PermissionMicrophone: undefined;
  Home: undefined;
  MapView: undefined;
  Navigation: undefined;
  Profile: undefined;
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
    <Stack.Screen name="Home" component={HomeScreen} />
    <Stack.Screen name="MapView" component={MapViewScreen} />
    <Stack.Screen name="Navigation" component={NavigationScreen} />
    <Stack.Screen name="Profile" component={ProfileScreen} />
  </Stack.Navigator>
);

export default AppNavigator;
