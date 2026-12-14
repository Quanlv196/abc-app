/**
 * Root layout: gesture root + stack navigator + one-time web boot + debug overlay.
 * (Fonts/splash are added in the full setup step after the spike GO.)
 */
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DiagOverlay } from '@/features/diagnostics/diag-overlay';
import { bootWeb } from '@/features/pwa/web-boot';

export default function RootLayout() {
  useEffect(() => {
    bootWeb();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack screenOptions={{ headerShown: false }} />
      <DiagOverlay />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
