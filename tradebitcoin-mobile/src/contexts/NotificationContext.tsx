import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { RootState } from '../store/store';
import {
  addNotification,
  markAsRead,
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
  setPushPermissionStatus,
  setNotificationsEnabled,
} from '../store/slices/notificationSlice';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

interface NotificationContextType {
  expoPushToken: string | null;
  notification: Notifications.Notification | null;
  schedulePriceAlert: (symbol: string, targetPrice: number, direction: 'above' | 'below') => void;
  scheduleTradeReminder: (message: string, delay: number) => void;
  sendNotification: (title: string, body: string, data?: any) => Promise<void>;
  requestPermissions: () => Promise<boolean>;
  isNotificationPermissionGranted: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
}

export function NotificationProvider({ children }: NotificationProviderProps) {
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);
  const { notificationPreferences } = useSelector((state: RootState) => state.notifications);

  const [expoPushToken, setExpoPushToken] = React.useState<string | null>(null);
  const [notification, setNotification] = React.useState<Notifications.Notification | null>(null);
  const [isNotificationPermissionGranted, setIsNotificationPermissionGranted] = React.useState(false);

  // Register for push notifications
  useEffect(() => {
    registerForPushNotificationsAsync().then(token => setExpoPushToken(token));

    // Handle incoming notifications
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
      
      // Add to Redux store
      if (notification.request.content.data) {
        dispatch(addNotification({
          id: notification.request.identifier,
          title: notification.request.content.title || '',
          message: notification.request.content.body || '',
          type: notification.request.content.data.type || 'INFO',
          priority: notification.request.content.data.priority || 'NORMAL',
          status: 'UNREAD',
          data: notification.request.content.data,
          createdAt: new Date(),
          userId: user?.id || '',
        }));
      }
    });

    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      // Handle notification response (tap)
      console.log('Notification response:', response);
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }, [user]);

  const registerForPushNotificationsAsync = async (): Promise<string | null> => {
    let token = null;

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        alert('Failed to get push token for push notification!');
        dispatch(setPushPermissionStatus('denied'));
        return null;
      }

      token = (await Notifications.getExpoPushTokenAsync()).data;
      dispatch(setPushPermissionStatus('granted'));
      setIsNotificationPermissionGranted(true);
      
      console.log('Expo push token:', token);
      
      // Subscribe to push notifications
      try {
        await dispatch(subscribeToPushNotifications({
          id: token,
          endpoint: token,
          keys: {
            p256dh: 'dummy',
            auth: 'dummy',
          },
          deviceInfo: {
            platform: Platform.OS,
            userAgent: 'TradeBitcoinMobile',
            model: Device.modelName || 'Unknown',
            osVersion: Device.osVersion || 'Unknown',
            appVersion: '1.0.0',
          },
          isActive: true,
          lastUsedAt: new Date(),
          createdAt: new Date(),
        })).unwrap();
        
        dispatch(setNotificationsEnabled(true));
      } catch (error) {
        console.error('Failed to subscribe to push notifications:', error);
      }
    } else {
      alert('Must use physical device for Push Notifications');
      dispatch(setPushPermissionStatus('denied'));
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    return token;
  };

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      const granted = status === 'granted';
      
      dispatch(setPushPermissionStatus(granted ? 'granted' : 'denied'));
      setIsNotificationPermissionGranted(granted);
      
      return granted;
    } catch (error) {
      console.error('Failed to request notification permissions:', error);
      return false;
    }
  };

  const sendNotification = async (title: string, body: string, data?: any) => {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: notificationPreferences.soundEnabled ? 'default' : undefined,
          vibrate: notificationPreferences.vibrationEnabled ? [0, 250, 250, 250] : undefined,
        },
        trigger: null, // Send immediately
      });
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  };

  const schedulePriceAlert = (symbol: string, targetPrice: number, direction: 'above' | 'below') => {
    // This would typically integrate with your trading API
    const alertMessage = `${symbol} ${direction} $${targetPrice}`;
    
    Notifications.scheduleNotificationAsync({
      content: {
        title: 'Price Alert',
        body: alertMessage,
        data: {
          type: 'PRICE_ALERT',
          symbol,
          targetPrice,
          direction,
        },
        sound: notificationPreferences.soundEnabled ? 'default' : undefined,
        vibrate: notificationPreferences.vibrationEnabled ? [0, 250, 250, 250] : undefined,
      },
      trigger: {
        seconds: 60, // This is a placeholder - in reality, this would be based on price data
        repeats: false,
      },
    });
  };

  const scheduleTradeReminder = (message: string, delay: number) => {
    Notifications.scheduleNotificationAsync({
      content: {
        title: 'Trade Reminder',
        body: message,
        data: {
          type: 'TRADE',
        },
        sound: notificationPreferences.soundEnabled ? 'default' : undefined,
        vibrate: notificationPreferences.vibrationEnabled ? [0, 250, 250, 250] : undefined,
      },
      trigger: {
        seconds: delay,
        repeats: false,
      },
    });
  };

  const contextValue: NotificationContextType = {
    expoPushToken,
    notification,
    schedulePriceAlert,
    scheduleTradeReminder,
    sendNotification,
    requestPermissions,
    isNotificationPermissionGranted,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}