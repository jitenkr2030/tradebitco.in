import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function OrderScreen() {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0f4c75', '#3282b8']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Place Order</Text>
      </LinearGradient>
      
      <View style={styles.content}>
        <View style={styles.comingSoonCard}>
          <Text style={styles.comingSoonText}>Order Screen</Text>
          <Text style={styles.comingSoonDescription}>
            This screen will allow users to place buy/sell orders with various order types.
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