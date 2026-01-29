import React from 'react';
import {
    View,
    TouchableOpacity,
    StyleSheet,
    Text,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COMPONENT_SIZES, BORDER_RADIUS } from '../styles/theme/theme';
import { scale, moderateScale, iconSize, fontSize, wp } from '../utils/responsive';
import { useTheme } from '../context/ThemeContext';
import TTSService from '../utils/TTSService';

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
    const insets = useSafeAreaInsets();
    const { colors } = useTheme();

    const focusedOptions = descriptors[state.routes[state.index].key].options;

    const tabBarStyle = focusedOptions.tabBarStyle as any;
    if (tabBarStyle?.display === 'none') {
        return null;
    }

    return (
        <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, scale(20)) }]}>
            <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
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
                        const displayName = getDisplayName(route.name);
                        TTSService.speak(`Switching to ${displayName} tab`);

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
                                <View style={[styles.centerButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
                                    <MaterialIcons name={iconName} size={iconSize(32)} color={colors.textLight} />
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
                                size={iconSize(26)}
                                color={isFocused ? colors.primary : colors.textGray}
                            />
                            <Text style={[
                                styles.label,
                                { color: isFocused ? colors.primary : colors.textGray, fontWeight: isFocused ? '600' : '400' }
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
        width: wp(100),
        alignItems: 'center',
        paddingHorizontal: scale(20),
    },
    container: {
        flexDirection: 'row',
        width: '100%',
        height: COMPONENT_SIZES.tabBarHeight,
        borderRadius: BORDER_RADIUS.xxl,
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingHorizontal: scale(10),
        borderWidth: 1,
        // shadowColor: '#000',
        shadowOffset: { width: 0, height: scale(10) },
        shadowOpacity: 0.12,
        shadowRadius: scale(15),
        // Elevation for Android
        elevation: 10,
    },
    tabButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: scale(10),
    },
    centerButtonWrapper: {
        marginTop: -scale(30),
    },
    centerButton: {
        width: moderateScale(65),
        height: moderateScale(65),
        borderRadius: moderateScale(33),
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 20,
        shadowOffset: { width: 0, height: scale(6) },
        shadowOpacity: 0.4,
        shadowRadius: scale(10),
    },
    label: {
        fontSize: fontSize(11),
        marginTop: scale(4),
    },
});

export default CustomTabBar;
