import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, RefreshControl, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { getNotifications, getSessionEmail, initNotificationsTable, saveNotification, getMetadata, setMetadata, initMetadataTable, Notification } from '../../database/userDatabase';
import { COLORS } from '../../styles/theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
    const insets = useSafeAreaInsets();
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
                        color: COLORS.primary,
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
    }, [loadNotifications]);

    const onRefresh = () => {
        setRefreshing(true);
        loadNotifications();
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialIcons name="arrow-back" size={24} color={COLORS.textDark} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Notifications</Text>
            </View>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />
                    }
                >
                    {notifications.length > 0 ? (
                        notifications.map((item) => (
                            <View key={item.id} style={[styles.notificationCard, item.is_read === 0 && styles.unreadCard]}>
                                <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
                                    <MaterialIcons name={item.icon} size={24} color={item.color} />
                                </View>
                                <View style={styles.textContainer}>
                                    <Text style={styles.title}>{item.title}</Text>
                                    <Text style={styles.message}>{item.message}</Text>
                                    <Text style={styles.time}>{item.time}</Text>
                                </View>
                                {item.is_read === 0 && <View style={styles.unreadDot} />}
                            </View>
                        ))
                    ) : (
                        <View style={styles.emptyContainer}>
                            <MaterialIcons name="notifications-none" size={80} color="#DDD" />
                            <Text style={styles.emptyText}>No notifications yet</Text>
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
        backgroundColor: COLORS.secondarySurface,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 25,
        paddingBottom: 20,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE',
    },
    backButton: {
        padding: 5,
        marginRight: 15,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.textDark,
    },
    scrollContent: {
        padding: 25,
        flexGrow: 1,
    },
    notificationCard: {
        flexDirection: 'row',
        backgroundColor: COLORS.surface,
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
        borderLeftColor: COLORS.primary,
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
        color: COLORS.textDark,
        marginBottom: 4,
    },
    message: {
        fontSize: 14,
        color: COLORS.textGray,
        lineHeight: 20,
        marginBottom: 8,
    },
    time: {
        fontSize: 12,
        color: COLORS.textGray,
        opacity: 0.6,
    },
    unreadDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: COLORS.primary,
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
        color: COLORS.textGray,
        marginTop: 10,
    }
});

export default NotificationsScreen;
