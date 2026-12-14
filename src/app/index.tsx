/**
 * Home (placeholder until screen 01 lands in P1). It is a SAFE POINT for SW updates:
 * `applyUpdateIfSafe()` runs on mount.
 *
 * SPIKE: the button below navigates to /dev/spike; its tap also unlocks Web Audio
 * (the spike's audio backends module registers a user-gesture unlock on import).
 * Remove the spike link + import at the end of P2.
 */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import '@/dev-spike/spike-audio-backends';
import { applyUpdateIfSafe } from '@/features/pwa/sw-update-manager';

const BUILD_ID = process.env.EXPO_PUBLIC_BUILD_ID ?? 'dev';

export default function HomeScreen() {
  useEffect(() => {
    applyUpdateIfSafe();
  }, []);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Bé vui học</Text>
      <Pressable style={styles.button} onPress={() => router.push('/dev/spike')} accessibilityRole="button">
        <Text style={styles.buttonText}>Mở spike PWA</Text>
      </Pressable>
      <Text style={styles.build}>build {BUILD_ID}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, backgroundColor: '#FFF7E8' },
  title: { fontSize: 40, fontWeight: '800', color: '#3B2A1A' },
  button: { minHeight: 64, paddingHorizontal: 32, borderRadius: 999, backgroundColor: '#FF8A3D', justifyContent: 'center' },
  buttonText: { fontSize: 24, fontWeight: '700', color: '#fff' },
  build: { fontSize: 12, color: '#8a7a6a' },
});
