/**
 * Root layout: fonts + splash, gesture root, one-time web boot + audio unlock,
 * StandaloneGuard (web: must run from the Home Screen icon) → HydrationGate (safe
 * progress hydrate / recovery) → Stack. Debug overlay renders only with `?debug=1`.
 */
import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { Nunito_400Regular, Nunito_700Bold } from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { colors } from '@/design-system/tokens';
import { installAudioUnlock } from '@/features/audio/audio-unlock';
import { diag } from '@/features/diagnostics/diag-log';
import { DiagOverlay } from '@/features/diagnostics/diag-overlay';
import { HydrationGate } from '@/features/progress/hydration-gate';
import { StandaloneGuard } from '@/features/pwa/standalone-guard';
import { bootWeb } from '@/features/pwa/web-boot';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Baloo2_800ExtraBold, Nunito_400Regular, Nunito_700Bold });

  useEffect(() => {
    bootWeb();
    installAudioUnlock();
  }, []);

  useEffect(() => {
    if (fontError) diag('font load failed', fontError);
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <StandaloneGuard>
        <HydrationGate>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgCream } }} />
        </HydrationGate>
      </StandaloneGuard>
      <DiagOverlay />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bgCream } });
