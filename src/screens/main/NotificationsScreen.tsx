import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, RefreshControl, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { getNotifications, getSessionEmail, initNotificationsTable, saveNotification, getMetadata, setMetadata, initMetadataTable, Notification } from '../../database/userDatabase';
import { useTheme } from '../../context/ThemeContext';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadNotifications = useCallback(async () => {
        try {
            await initNotificationsTable();
            await initMetadataTable();

            const email = await getSessionEmail();
            if (email) {
                // Check if welcome message was ever sent
                const welcomeSent = await getMetadata(email, 'welcome_notification_sent');

                if (!welcomeSent) {
                    await saveNotification({
                        user_email: email,
                        title: 'Welcome to Notifications!',
                        message: 'Stay updated with your navigation alerts and system updates right here.',
                        time: 'Just now',
                        icon: 'notifications-active',
                        color: colors.primary,
                        is_read: 0
                    });
                    await setMetadata(email, 'welcome_notification_sent', 'true');
                }

                const data = await getNotifications(email);
                setNotifications(data);
            }
        } catch (e) {
            console.error('Failed to load notifications:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadNotifications();
        TTSService.speak("Notifications Screen. Stay updated with your navigation alerts and system updates. You can pull down to refresh.");
    }, [loadNotifications]);

    const onRefresh = () => {
        setRefreshing(true);
        loadNotifications();
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
            <View style={[styles.header, { paddingTop: insets.top + 10, backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <AccessibleButton label="Go back" onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialIcons name="arrow-back" size={24} color={colors.textDark} />
                </AccessibleButton>
                <Text style={[styles.headerTitle, { color: colors.textDark }]}>Notifications</Text>
            </View>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
                    }
                >
                    {notifications.length > 0 ? (
                        notifications.map((item) => (
                            <AccessibleButton
                                key={item.id}
                                label={`${item.title}. ${item.message}. Shared ${item.time}`}
                                style={[styles.notificationCard, { backgroundColor: colors.surface }, item.is_read === 0 && { borderLeftColor: colors.primary, borderLeftWidth: 4 }]}
                            >
                                <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
                                    <MaterialIcons name={item.icon} size={24} color={item.color} />
                                </View>
                                <View style={styles.textContainer}>
                                    <Text style={[styles.title, { color: colors.textDark }]}>{item.title}</Text>
                                    <Text style={[styles.message, { color: colors.textGray }]}>{item.message}</Text>
                                    <Text style={[styles.time, { color: colors.textGray }]}>{item.time}</Text>
                                </View>
                                {item.is_read === 0 && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
                            </AccessibleButton>
                        ))
                    ) : (
                        <View style={styles.emptyContainer}>
                            <MaterialIcons name="notifications-none" size={80} color={colors.border} />
                            <Text style={[styles.emptyText, { color: colors.textGray }]}>No notifications yet</Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 25,
        paddingBottom: 20,
        borderBottomWidth: 1,
    },
    backButton: {
        padding: 5,
        marginRight: 15,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    scrollContent: {
        padding: 25,
        flexGrow: 1,
    },
    notificationCard: {
        flexDirection: 'row',
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
        position: 'relative',
    },
    unreadCard: {
        borderLeftWidth: 4,
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    message: {
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 8,
    },
    time: {
        fontSize: 12,
        opacity: 0.6,
    },
    unreadDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        position: 'absolute',
        top: 15,
        right: 15,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        fontSize: 16,
        marginTop: 10,
    }
});

export default NotificationsScreen;
