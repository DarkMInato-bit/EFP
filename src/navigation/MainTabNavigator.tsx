import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import HomeScreen from '../screens/main/HomeScreen';
import MapViewScreen from '../screens/main/MapViewScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import HistoryScreen from '../screens/main/HistoryScreen';
import NavigationScreen from '../screens/main/NavigationScreen';
import { theme } from '../styles/theme/theme';

import CustomTabBar from './CustomTabBar';

export type MainTabParamList = {
    HomeTab: undefined;
    MapTab: { voiceDestination?: string } | undefined;
    NavigationTab: {
        start: { latitude: number; longitude: number };
        end: { latitude: number; longitude: number };
        distance?: number;
        destinationName?: string;
        // OSRM route geometry as GeoJSON LineString. Optional — when present,
        // NavigationScreen uses it to give path-aware bearing guidance instead
        // of just distance updates.
        routeGeoJSON?: any;
    } | undefined;
    HistoryTab: undefined;
    ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

const MainTabNavigator = () => {
    return (
        <Tab.Navigator
            tabBar={(props) => <CustomTabBar {...props} />}
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
            }}
        >
            <Tab.Screen
                name="HomeTab"
                component={HomeScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <MaterialIcons name="home" size={size} color={color} />
                    ),
                }}
            />
            <Tab.Screen
                name="MapTab"
                component={MapViewScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <MaterialIcons name="explore" size={size} color={color} />
                    ),
                }}
            />
            <Tab.Screen
                name="NavigationTab"
                component={NavigationScreen}
            />
            <Tab.Screen
                name="HistoryTab"
                component={HistoryScreen}
            />
            <Tab.Screen
                name="ProfileTab"
                component={ProfileScreen}
                options={{
                    tabBarIcon: ({ color, size }) => (
                        <MaterialIcons name="person" size={size} color={color} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

export default MainTabNavigator;