import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS' | 'TRADE' | 'SYSTEM' | 'SECURITY' | 'BILLING' | 'MARKET' | 'PRICE_ALERT' | 'TRADE_EXECUTION' | 'SOCIAL_UPDATE' | 'STRATEGY_UPDATE' | 'MARKET_NEWS';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'UNREAD' | 'READ' | 'ARCHIVED' | 'SENT' | 'DELIVERED' | 'FAILED';
  data?: any; // Additional data payload
  icon?: string;
  actionUrl?: string;
  actionLabel?: string;
  readAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  expiresAt?: Date;
  userId: string;
}

export interface PushSubscription {
  id: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceInfo: {
    platform: string;
    userAgent: string;
    model?: string;
    osVersion?: string;
    appVersion: string;
  };
  isActive: boolean;
  lastUsedAt: Date;
  unsubscribedAt?: Date;
  createdAt: Date;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  pushSubscriptions: PushSubscription[];
  notificationPreferences: {
    priceAlerts: boolean;
    tradeExecutions: boolean;
    socialUpdates: boolean;
    strategyUpdates: boolean;
    marketNews: boolean;
    systemNotifications: boolean;
    quietHours: {
      enabled: boolean;
      startTime: string; // HH:mm format
      endTime: string; // HH:mm format
      timezone: string;
    };
    soundEnabled: boolean;
    vibrationEnabled: boolean;
    ledEnabled: boolean;
    ledColor: string;
  };
  isLoading: boolean;
  error: string | null;
  lastFetch: Date | null;
  pushPermissionStatus: 'default' | 'granted' | 'denied';
  notificationsEnabled: boolean;
}

const initialState: NotificationState = {
  notifications: [],
  unreadCount: 0,
  pushSubscriptions: [],
  notificationPreferences: {
    priceAlerts: true,
    tradeExecutions: true,
    socialUpdates: true,
    strategyUpdates: true,
    marketNews: true,
    systemNotifications: true,
    quietHours: {
      enabled: false,
      startTime: '22:00',
      endTime: '08:00',
      timezone: 'UTC',
    },
    soundEnabled: true,
    vibrationEnabled: true,
    ledEnabled: true,
    ledColor: '#00FF00',
  },
  isLoading: false,
  error: null,
  lastFetch: null,
  pushPermissionStatus: 'default',
  notificationsEnabled: false,
};

// Async thunks
export const fetchNotifications = createAsyncThunk(
  'notifications/fetchNotifications',
  async (params: { limit?: number; offset?: number; status?: string }, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const queryParams = new URLSearchParams();
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.offset) queryParams.append('offset', params.offset.toString());
      if (params.status) queryParams.append('status', params.status);
      
      const response = await fetch(`http://localhost:3000/api/notifications?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch notifications');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (notificationIds: string[], { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/notifications/read', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ notificationIds }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to mark notifications as read');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteNotification = createAsyncThunk(
  'notifications/deleteNotification',
  async (notificationId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete notification');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const subscribeToPushNotifications = createAsyncThunk(
  'notifications/subscribeToPushNotifications',
  async (subscription: PushSubscription, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/notifications/push/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(subscription),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to subscribe to push notifications');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const unsubscribeFromPushNotifications = createAsyncThunk(
  'notifications/unsubscribeFromPushNotifications',
  async (subscriptionId: string, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:3000/api/notifications/push/unsubscribe/${subscriptionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to unsubscribe from push notifications');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateNotificationPreferences = createAsyncThunk(
  'notifications/updatePreferences',
  async (preferences: Partial<NotificationState['notificationPreferences']>, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(preferences),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update notification preferences');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const sendTestNotification = createAsyncThunk(
  'notifications/sendTestNotification',
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:3000/api/notifications/test', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to send test notification');
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    addNotification: (state, action: PayloadAction<Notification>) => {
      state.notifications.unshift(action.payload);
      state.unreadCount += action.payload.status === 'UNREAD' ? 1 : 0;
      state.notificationsEnabled = true;
    },
    updateNotification: (state, action: PayloadAction<{ id: string; updates: Partial<Notification> }>) => {
      const notification = state.notifications.find(n => n.id === action.payload.id);
      if (notification) {
        const wasUnread = notification.status === 'UNREAD';
        Object.assign(notification, action.payload.updates);
        const isUnread = notification.status === 'UNREAD';
        
        if (wasUnread && !isUnread) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        } else if (!wasUnread && isUnread) {
          state.unreadCount += 1;
        }
      }
    },
    markAllAsRead: (state) => {
      state.notifications.forEach(notification => {
        if (notification.status === 'UNREAD') {
          notification.status = 'READ';
          notification.readAt = new Date();
        }
      });
      state.unreadCount = 0;
    },
    clearAllNotifications: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
    },
    setPushPermissionStatus: (state, action: PayloadAction<'default' | 'granted' | 'denied'>) => {
      state.pushPermissionStatus = action.payload;
    },
    setNotificationsEnabled: (state, action: PayloadAction<boolean>) => {
      state.notificationsEnabled = action.payload;
    },
    updateNotificationPreferences: (state, action: PayloadAction<Partial<NotificationState['notificationPreferences']>>) => {
      state.notificationPreferences = { ...state.notificationPreferences, ...action.payload };
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch notifications
      .addCase(fetchNotifications.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notifications = action.payload.notifications;
        state.unreadCount = action.payload.unreadCount;
        state.lastFetch = new Date();
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Mark as read
      .addCase(markAsRead.fulfilled, (state, action) => {
        const updatedIds = action.payload;
        state.notifications.forEach(notification => {
          if (updatedIds.includes(notification.id) && notification.status === 'UNREAD') {
            notification.status = 'READ';
            notification.readAt = new Date();
          }
        });
        state.unreadCount = Math.max(0, state.unreadCount - updatedIds.length);
      })
      .addCase(markAsRead.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Delete notification
      .addCase(deleteNotification.fulfilled, (state, action) => {
        const notification = state.notifications.find(n => n.id === action.payload.id);
        if (notification && notification.status === 'UNREAD') {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
        state.notifications = state.notifications.filter(n => n.id !== action.payload.id);
      })
      .addCase(deleteNotification.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Subscribe to push notifications
      .addCase(subscribeToPushNotifications.fulfilled, (state, action) => {
        const existingIndex = state.pushSubscriptions.findIndex(sub => sub.id === action.payload.id);
        if (existingIndex !== -1) {
          state.pushSubscriptions[existingIndex] = action.payload;
        } else {
          state.pushSubscriptions.push(action.payload);
        }
        state.pushPermissionStatus = 'granted';
        state.notificationsEnabled = true;
      })
      .addCase(subscribeToPushNotifications.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Unsubscribe from push notifications
      .addCase(unsubscribeFromPushNotifications.fulfilled, (state, action) => {
        state.pushSubscriptions = state.pushSubscriptions.filter(sub => sub.id !== action.payload.id);
        if (state.pushSubscriptions.length === 0) {
          state.pushPermissionStatus = 'default';
        }
      })
      .addCase(unsubscribeFromPushNotifications.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Update notification preferences
      .addCase(updateNotificationPreferences.fulfilled, (state, action) => {
        state.notificationPreferences = action.payload;
      })
      .addCase(updateNotificationPreferences.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  addNotification,
  updateNotification,
  markAllAsRead,
  clearAllNotifications,
  setPushPermissionStatus,
  setNotificationsEnabled,
  updateNotificationPreferences: updateNotificationPreferencesAction,
  clearError,
} = notificationSlice.actions;

export default notificationSlice.reducer;