import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const navigation = useNavigation();

  const handleGetStarted = () => {
    navigation.navigate('Auth' as never);
  };

  return (
    <ImageBackground
      source={require('../assets/images/welcome-bg.jpg')}
      style={styles.backgroundImage}
    >
      <LinearGradient
        colors={['rgba(26, 26, 46, 0.8)', 'rgba(22, 33, 62, 0.9)']}
        style={styles.overlay}
      >
        <View style={styles.container}>
          <View style={styles.content}>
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
            </View>

            <View style={styles.taglineContainer}>
              <Text style={styles.tagline}>
                Trade Bitcoin with{' '}
                <Text style={styles.taglineHighlight}>Superhuman Intelligence</Text>
              </Text>
              <Text style={styles.description}>
                AI-powered trading bots, real-time analytics, and automated strategies
                to maximize your profits in the cryptocurrency market.
              </Text>
            </View>

            <View style={styles.features}>
              <View style={styles.feature}>
                <LinearGradient
                  colors={['#00FF88', '#00CC6A']}
                  style={styles.featureIcon}
                >
                  <Text style={styles.featureEmoji}>🤖</Text>
                </LinearGradient>
                <Text style={styles.featureText}>AI Trading Bots</Text>
              </View>
              
              <View style={styles.feature}>
                <LinearGradient
                  colors={['#00D4FF', '#0099CC']}
                  style={styles.featureIcon}
                >
                  <Text style={styles.featureEmoji}>📊</Text>
                </LinearGradient>
                <Text style={styles.featureText}>Real-time Analytics</Text>
              </View>
              
              <View style={styles.feature}>
                <LinearGradient
                  colors={['#FF6B6B', '#FF4757']}
                  style={styles.featureIcon}
                >
                  <Text style={styles.featureEmoji}>🔒</Text>
                </LinearGradient>
                <Text style={styles.featureText}>Bank-level Security</Text>
              </View>
            </View>

            <View style={styles.stats}>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>150K+</Text>
                <Text style={styles.statLabel}>Active Traders</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>$2.5B+</Text>
                <Text style={styles.statLabel}>Volume Traded</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>98.7%</Text>
                <Text style={styles.statLabel}>Uptime</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity style={styles.getStartedButton} onPress={handleGetStarted}>
            <LinearGradient
              colors={['#0f4c75', '#3282b8']}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>Get Started</Text>
              <Text style={styles.buttonArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    width,
    height,
    resizeMode: 'cover',
  },
  overlay: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 30,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  logoGradient: {
    flex: 1,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: 'white',
  },
  brandName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    letterSpacing: 1,
  },
  taglineContainer: {
    alignItems: 'center',
    marginBottom: 60,
    paddingHorizontal: 20,
  },
  tagline: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    lineHeight: 36,
    marginBottom: 16,
  },
  taglineHighlight: {
    color: '#3282b8',
  },
  description: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 24,
  },
  features: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 60,
    paddingHorizontal: 20,
  },
  feature: {
    alignItems: 'center',
    flex: 1,
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureEmoji: {
    fontSize: 24,
  },
  featureText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
    textAlign: 'center',
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 40,
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
  },
  getStartedButton: {
    marginTop: 40,
  },
  buttonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginRight: 8,
  },
  buttonArrow: {
    fontSize: 20,
    color: 'white',
  },
});