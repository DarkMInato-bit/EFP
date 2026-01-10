import React from 'react';
import {
    View,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    Text,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS } from '../styles/theme/theme';

const { width } = Dimensions.get('window');
const TAB_BAR_HEIGHT = 70;

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
    const insets = useSafeAreaInsets();

    const focusedOptions = descriptors[state.routes[state.index].key].options;

    const tabBarStyle = focusedOptions.tabBarStyle as any;
    if (tabBarStyle?.display === 'none') {
        return null;
    }

    return (
        <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.container}>
                {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key];
                    const isFocused = state.index === index;

                    const getDisplayName = (name: string) => {
                        switch (name) {
                            case 'HomeTab': return 'Home';
                            case 'MapTab': return 'Map';
                            case 'NavigationTab': return 'camera-enhance';
                            case 'HistoryTab': return 'History';
                            case 'ProfileTab': return 'Profile';
                            default: return name;
                        }
                    };

                    const onPress = () => {
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        });

                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name);
                        }
                    };

                    let iconName = 'help-outline';
                    if (route.name === 'HomeTab') iconName = 'home';
                    else if (route.name === 'MapTab') iconName = 'explore';
                    else if (route.name === 'NavigationTab') iconName = 'camera-alt';
                    else if (route.name === 'HistoryTab') iconName = 'schedule';
                    else if (route.name === 'ProfileTab') iconName = 'person-outline';

                    if (route.name === 'NavigationTab') {
                        return (
                            <TouchableOpacity
                                key={route.key}
                                onPress={onPress}
                                style={styles.centerButtonWrapper}
                                activeOpacity={0.8}
                            >
                                <View style={styles.centerButton}>
                                    <MaterialIcons name={iconName} size={32} color="#FFFFFF" />
                                </View>
                            </TouchableOpacity>
                        );
                    }

                    return (
                        <TouchableOpacity
                            key={route.key}
                            onPress={onPress}
                            style={styles.tabButton}
                            activeOpacity={0.7}
                        >
                            <MaterialIcons
                                name={iconName}
                                size={26}
                                color={isFocused ? COLORS.primary : '#555555'}
                            />
                            <Text style={[
                                styles.label,
                                { color: isFocused ? COLORS.primary : '#555555', fontWeight: isFocused ? '600' : '400' }
                            ]}>
                                {getDisplayName(route.name)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        bottom: 0,
        width: width,
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    container: {
        flexDirection: 'row',
        width: '100%',
        height: TAB_BAR_HEIGHT,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingHorizontal: 10,
        borderWidth: 1,
        backgroundColor: COLORS.secondarySurface,
        borderColor: COLORS.primary,
        // Shadow for iOS
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.12,
        shadowRadius: 15,
        // Elevation for Android
        elevation: 10,
    },
    tabButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 10,
    },
    centerButtonWrapper: {
        marginTop: -30,
    },
    centerButton: {
        width: 65,
        height: 65,
        borderRadius: 33,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 20,
        backgroundColor: COLORS.primary,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
    },
    label: {
        fontSize: 11,
        marginTop: 4,
    },
});

export default CustomTabBar;
