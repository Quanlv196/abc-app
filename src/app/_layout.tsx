/**
 * Root layout: fonts + splash, gesture root, one-time web boot + audio unlock,
 * StandaloneGuard (web: must run from the Home Screen icon) → HydrationGate (safe
 * progress hydrate / recovery) → Stack. Debug overlay: `?debug=1` or the parent area.
 */
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Font files live in the repo, not in an npm package: Expo exports package assets under
// assets/node_modules/, a folder name Cloudflare Pages never uploads (404 in production).
import Baloo2_800ExtraBold from '@/assets/fonts/Baloo2_800ExtraBold.ttf';
import Nunito_400Regular from '@/assets/fonts/Nunito_400Regular.ttf';
import Nunito_700Bold from '@/assets/fonts/Nunito_700Bold.ttf';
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
