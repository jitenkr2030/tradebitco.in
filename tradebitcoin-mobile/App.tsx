import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import LinearGradient from 'expo-linear-gradient';

// Navigation
import TradingNavigator from './src/navigation/TradingNavigator';
import AuthNavigator from './src/navigation/AuthNavigator';

// Store
import { store } from './src/store/store';

// Screens
import WelcomeScreen from './src/screens/WelcomeScreen';
import LoadingScreen from './src/screens/LoadingScreen';

// Context
import { AuthProvider } from './src/contexts/AuthContext';
import { WebSocketProvider } from './src/contexts/WebSocketContext';
import { NotificationProvider } from './src/contexts/NotificationContext';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function AppStack() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1a1a2e',
          borderTopColor: '#16213e',
          height: 60,
          paddingBottom: 5,
        },
        tabBarActiveTintColor: '#0f4c75',
        tabBarInactiveTintColor: '#888',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen 
        name="Trading" 
        component={TradingNavigator}
        options={{
          title: 'Trade',
          tabBarIcon: ({ color, size }) => (
            <LinearGradient
              colors={['#0f4c75', '#3282b8']}
              style={{ padding: 8, borderRadius: 8 }}
            >
              <TradingIcon color="white" size={size} />
            </LinearGradient>
          ),
        }}
      />
      <Tab.Screen 
        name="Bots" 
        component={TradingNavigator}
        options={{
          title: 'Bots',
          tabBarIcon: ({ color, size }) => (
            <LinearGradient
              colors={['#bbe1fa', '#3282b8']}
              style={{ padding: 8, borderRadius: 8 }}
            >
              <BotIcon color="white" size={size} />
            </LinearGradient>
          ),
        }}
      />
      <Tab.Screen 
        name="Portfolio" 
        component={TradingNavigator}
        options={{
          title: 'Portfolio',
          tabBarIcon: ({ color, size }) => (
            <LinearGradient
              colors={['#0f3460', '#16213e']}
              style={{ padding: 8, borderRadius: 8 }}
            >
              <PortfolioIcon color="white" size={size} />
            </LinearGradient>
          ),
        }}
      />
      <Tab.Screen 
        name="Settings" 
        component={TradingNavigator}
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <LinearGradient
              colors={['#533483', '#8b5cf6']}
              style={{ padding: 8, borderRadius: 8 }}
            >
              <SettingsIcon color="white" size={size} />
            </LinearGradient>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// Icon components (simple SVG-like components)
const TradingIcon = ({ color, size }: { color: string; size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/>
  </svg>
);

const BotIcon = ({ color, size }: { color: string; size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
  </svg>
);

const PortfolioIcon = ({ color, size }: { color: string; size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
);

const SettingsIcon = ({ color, size }: { color: string; size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.82,11.69,4.82,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
  </svg>
);

export default function App() {
  useEffect(() => {
    // Initialize app
    console.log('TradeBitcoin Mobile App initialized');
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <SafeAreaProvider>
          <AuthProvider>
            <WebSocketProvider>
              <NotificationProvider>
                <NavigationContainer>
                  <Stack.Navigator 
                    screenOptions={{ headerShown: false }}
                    initialRouteName="Loading"
                  >
                    <Stack.Screen name="Loading" component={LoadingScreen} />
                    <Stack.Screen name="Welcome" component={WelcomeScreen} />
                    <Stack.Screen name="Auth" component={AuthNavigator} />
                    <Stack.Screen name="Main" component={AppStack} />
                  </Stack.Navigator>
                  <StatusBar style="light" backgroundColor="#1a1a2e" />
                </NavigationContainer>
              </NotificationProvider>
            </WebSocketProvider>
          </AuthProvider>
        </SafeAreaProvider>
      </Provider>
    </GestureHandlerRootView>
  );
}
