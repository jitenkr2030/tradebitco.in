import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { useWebSocket } from '../contexts/WebSocketContext';

const { width, height } = Dimensions.get('window');

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function LoadingScreen() {
  const navigation = useNavigation();
  const { isAuthenticated, user, biometricEnabled } = useAuth();
  const { isConnected } = useWebSocket();
  const [loadingMessage, setLoadingMessage] = useState('Initializing...');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Simulate loading steps
      const steps = [
        { message: 'Loading user data...', progress: 20 },
        { message: 'Connecting to market data...', progress: 40 },
        { message: 'Initializing trading engine...', progress: 60 },
        { message: 'Setting up notifications...', progress: 80 },
        { message: 'Almost ready...', progress: 90 },
        { message: 'Welcome to TradeBitcoin!', progress: 100 },
      ];

      for (const step of steps) {
        setLoadingMessage(step.message);
        setProgress(step.progress);
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Hide the splash screen
      await SplashScreen.hideAsync();

      // Navigate based on authentication status
      if (isAuthenticated && user) {
        // If biometric is enabled, go to biometric auth
        if (biometricEnabled) {
          navigation.navigate('BiometricAuth' as never);
        } else {
          // Go directly to main app
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' as never }],
          });
        }
      } else {
        // Not authenticated, go to auth
        navigation.reset({
          index: 0,
          routes: [{ name: 'Welcome' as never }],
        });
      }
    } catch (error) {
      console.error('Failed to initialize app:', error);
      setLoadingMessage('Failed to initialize. Please restart the app.');
    }
  };

  return (
    <LinearGradient
      colors={['#1a1a2e', '#16213e', '#0f3460']}
      style={styles.container}
    >
      <View style={styles.content}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <LinearGradient
              colors={['#0f4c75', '#3282b8']}
              style={styles.logoGradient}
            >
              <Text style={styles.logoText}>TB</Text>
            </LinearGradient>
          </View>
          <Text style={styles.brandName}>TradeBitcoin</Text>
          <Text style={styles.tagline}>Mobile Trading Platform</Text>
        </View>

        {/* Loading Animation */}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3282b8" style={styles.activityIndicator} />
          <Text style={styles.loadingText}>{loadingMessage}</Text>
          
          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBackground}>
              <View 
                style={[
                  styles.progressBar, 
                  { width: `${progress}%` }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>{progress}%</Text>
          </View>
        </View>

        {/* Connection Status */}
        {isAuthenticated && (
          <View style={styles.statusContainer}>
            <View style={[
              styles.statusIndicator, 
              { backgroundColor: isConnected ? '#00FF88' : '#FF6B6B' }
            ]} />
            <Text style={styles.statusText}>
              {isConnected ? 'Connected to market data' : 'Connecting...'}
            </Text>
          </View>
        )}

        {/* Version Info */}
        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>v1.0.0</Text>
          <Text style={styles.copyrightText}>© 2024 TradeBitcoin Inc.</Text>
        </View>
      </View>

      {/* Background Pattern */}
      <View style={styles.backgroundPattern}>
        <LinearGradient
          colors={['rgba(50, 130, 184, 0.1)', 'rgba(15, 76, 117, 0.1)']}
          style={styles.patternGradient}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 60,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: height * 0.1,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 25,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  logoGradient: {
    flex: 1,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'white',
  },
  brandName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 14,
    color: '#888',
  },
  loadingContainer: {
    alignItems: 'center',
    marginBottom: height * 0.2,
  },
  activityIndicator: {
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginBottom: 30,
  },
  progressContainer: {
    alignItems: 'center',
    width: '100%',
  },
  progressBackground: {
    width: '80%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#3282b8',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#888',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 40,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    color: 'white',
  },
  versionContainer: {
    alignItems: 'center',
  },
  versionText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  copyrightText: {
    fontSize: 10,
    color: '#444',
  },
  backgroundPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.5,
  },
  patternGradient: {
    flex: 1,
  },
});