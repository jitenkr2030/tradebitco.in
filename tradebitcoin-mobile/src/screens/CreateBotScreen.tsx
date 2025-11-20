import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function CreateBotScreen() {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#533483', '#8b5cf6']} style={styles.header}>
        <Text style={styles.headerTitle}>Create Bot</Text>
      </LinearGradient>
      <View style={styles.content}><Text>Create Bot Screen</Text></View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#16213e' },
  header: { padding: 20, paddingTop: 60 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: 'white' },
  content: { flex: 1, padding: 20 },
});