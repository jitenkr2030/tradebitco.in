import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function EconomicCalendarScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Economic Calendar</Text>
      </View>
      <View style={styles.content}><Text>Economic Calendar Screen</Text></View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#16213e' },
  header: { padding: 20, paddingTop: 60 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: 'white' },
  content: { flex: 1, padding: 20 },
});