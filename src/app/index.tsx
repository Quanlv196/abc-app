/**
 * Screen 01 — Chào mừng (Figma `6:13`). SAFE POINT for service-worker updates.
 * "Bắt đầu": unlock audio inside the gesture → apply a waiting SW update (may reload)
 * → go to profile picker (02). Tapping the mascot 5 times opens the hidden backup screen.
 */
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppButton } from '@/design-system/components/app-button';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { colors, radius, sizes, solidShadow, spacing, swatches } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { unlockAudioNow } from '@/features/audio/audio-unlock';
import { speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { applyUpdateIfSafe, hasWaitingUpdate } from '@/features/pwa/sw-update-manager';

const BUILD_ID = process.env.EXPO_PUBLIC_BUILD_ID ?? 'dev';

/** Apply a waiting SW update at most once per page load; if no reload follows, carry on. */
let updateApplyAttempted = false;

/** Hidden parent entry: this many mascot taps, each within the gap of the previous one. */
const BACKUP_TAPS = 5;
const BACKUP_TAP_GAP_MS = 1000;

const CIRCLES = [
  { size: 220, left: '-15%', top: '-6%', color: colors.yellow },
  { size: 90, right: '-6%', top: '14%', color: colors.pink },
  { size: 160, right: '-10%', bottom: '8%', color: colors.blue },
] as const;

const TILES = [
  { label: 'A', swatch: swatches.orange, left: '10%', top: '15%', rotate: '-10deg' },
  { label: '1', swatch: swatches.blue, right: '12%', top: '25%', rotate: '8deg' },
  { label: 'Ă', swatch: swatches.pink, left: '7%', bottom: '22%', rotate: '6deg' },
  { label: '5', swatch: swatches.green, right: '8%', bottom: '24%', rotate: '-8deg' },
] as const;

function WelcomeBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, styles.passThrough]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="welcome" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.welcomeTop} />
            <Stop offset="1" stopColor={colors.welcomeBottom} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#welcome)" />
      </Svg>
      {CIRCLES.map(({ size, color, ...pos }, i) => (
        <View key={i} style={[styles.abs, pos, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]} />
      ))}
      {TILES.map(({ label, swatch, rotate, ...pos }) => (
        <View
          key={label}
          style={[
            styles.abs,
            styles.tile,
            pos,
            { backgroundColor: swatch.fill, boxShadow: solidShadow(5, swatch.shadow), transform: [{ rotate }] },
          ]}
        >
          <AppText variant="title" color={colors.white} style={styles.tileText}>
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  useScreenAudio(() => {
    void speakRefs(['prompts.welcome']);
  });

  useEffect(() => {
    applyUpdateIfSafe(); // cold start: check for / apply a waiting update
  }, []);

  const mascotTaps = useRef({ count: 0, lastAt: 0 });
  const tapMascot = () => {
    const now = Date.now();
    const { count, lastAt } = mascotTaps.current;
    const next = now - lastAt <= BACKUP_TAP_GAP_MS ? count + 1 : 1;
    mascotTaps.current = { count: next === BACKUP_TAPS ? 0 : next, lastAt: now };
    if (next === BACKUP_TAPS) router.push('/backup');
  };

  const start = () => {
    unlockAudioNow();
    if (hasWaitingUpdate() && !updateApplyAttempted) {
      updateApplyAttempted = true;
      applyUpdateIfSafe(); // page reloads on this screen; the next tap continues
      return;
    }
    router.push('/profiles');
  };

  return (
    <View style={styles.screen}>
      <WelcomeBackground />
      <View style={[styles.column, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.hero}>
          <Pressable onPress={tapMascot}>
            <ContentImage path={MASCOT.wave} size={200} accessibilityLabel="Bạn linh vật vẫy tay" />
          </Pressable>
          <AppText variant="hero" align="center">
            Bé Vui Học
          </AppText>
          <AppText variant="body" color={colors.textMuted} align="center">
            Chữ cái & Số cho bé 3–6 tuổi
          </AppText>
        </View>
        <AppButton label="Bắt đầu" onPress={start} />
        <AppText variant="caption" color={colors.textMuted} align="center">
          build {BUILD_ID}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  abs: { position: 'absolute' },
  passThrough: { pointerEvents: 'none' },
  tile: { width: 72, height: 72, borderRadius: radius.decoTile, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontSize: 40, lineHeight: 52 },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: sizes.contentMaxWidth,
    alignSelf: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
});
