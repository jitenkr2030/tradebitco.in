import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function PortfolioScreen() {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0f3460', '#16213e']} style={styles.header}>
        <Text style={styles.headerTitle}>Portfolio</Text>
      </LinearGradient>
      
      <View style={styles.content}>
        <View style={styles.comingSoonCard}>
          <Text style={styles.comingSoonText}>Portfolio Screen</Text>
          <Text style={styles.comingSoonDescription}>
            This screen will display portfolio performance, asset allocation, and investment goals.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#16213e',
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  comingSoonCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
  },
  comingSoonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  comingSoonDescription: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
  },
});