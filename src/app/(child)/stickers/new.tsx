/**
 * Screen 13 — Nhận sticker mới (Figma `22:345`): celebrates the first waiting sticker. It
 * leaves the queue only when the child presses the main button; then the next one shows, or
 * (none left) the album opens. With many waiting, "Nhận tất cả" takes them all and goes to
 * the album. "Để sau" keeps them for later.
 */
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { getFeedback, getSticker } from '@/content/content-loader';
import type { StickerDef } from '@/content/rewards-content-types';
import { AppButton } from '@/design-system/components/app-button';
import { ConfettiBurst } from '@/design-system/components/confetti-burst';
import { ContentImage } from '@/design-system/components/content-image';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { goBackOrHome } from '@/design-system/components/screen-header';
import { colors, radius, sizes, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { playStickerUnlock } from '@/features/feedback/feedback-player';
import { STICKER_ALBUM_HREF } from '@/features/navigation/index-route-hrefs';
import { useActiveProfile, useProgressStore } from '@/features/progress/progress-store';
import { ACK_ALL_FROM, celebrationHead, takeAutoOpenTurn } from '@/features/rewards/celebration-queue';

/** Buttons ignore touches this long, so a double tap on "Tiếp" cannot skip a sticker. */
const REVEAL_MS = 900;
/** "Để sau" leaves after this, so a second quick tap does not hit a button of the screen below. */
const LEAVE_MS = 350;

export default function NewStickerScreen() {
  const profile = useActiveProfile();
  const sticker = getSticker((profile && celebrationHead(profile)) ?? '');
  // Also the way out after the last sticker: confirming it empties the queue.
  if (!profile || !sticker) return <Redirect href={STICKER_ALBUM_HREF} />;
  return <StickerReveal key={sticker.id} sticker={sticker} waiting={profile.pendingCelebrations.length} profileId={profile.profileId} />;
}

interface StickerRevealProps {
  sticker: StickerDef;
  /** Stickers in the queue, this one included. */
  waiting: number;
  profileId: string;
}

function StickerReveal({ sticker, waiting, profileId }: StickerRevealProps) {
  const [revealed, setRevealed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const locked = !revealed || leaving;
  const reveal = useSharedValue(0);
  const artStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reveal.get() }, { rotate: `${(1 - reveal.get()) * -40}deg` }],
  }));
  useScreenAudio(() => playStickerUnlock(sticker));

  useEffect(() => {
    reveal.set(withSpring(1, { damping: 9, stiffness: 110 }));
    const timer = setTimeout(() => setRevealed(true), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [reveal]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(goBackOrHome, LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  const confirm = () => {
    if (!locked) useProgressStore.getState().ackCelebration(sticker.id);
  };
  const confirmAll = () => {
    if (!locked) useProgressStore.getState().ackAllCelebrations();
  };
  const later = () => {
    if (locked) return;
    takeAutoOpenTurn(profileId);
    setLeaving(true);
  };

  const { sets, images } = getFeedback();
  const mascot = sets.stickerUnlock?.image?.png;
  const { description } = sticker.unlock;

  return (
    <ScreenContainer
      footer={
        <View style={styles.actions}>
          <View style={styles.mainActions}>
            <AppButton label={waiting === 1 ? 'Xem bộ sưu tập' : 'Tiếp'} onPress={confirm} />
            {waiting >= ACK_ALL_FROM ? <AppButton label="Nhận tất cả" icon="star" swatch="pink" onPress={confirmAll} /> : null}
          </View>
          <PressScalePressable onPress={later} accessibilityLabel="Để sau" style={styles.later}>
            <AppText variant="body" color={colors.textMuted}>
              Để sau
            </AppText>
          </PressScalePressable>
        </View>
      }
    >
      <View style={styles.stage}>
        {images['confetti-burst'] ? <ConfettiBurst path={images['confetti-burst'].png} size={460} /> : null}
        <AppText variant="hero" align="center">
          Sticker mới!
        </AppText>
        <View style={styles.card}>
          <View style={styles.halo}>
            <Animated.View style={artStyle}>
              <ContentImage path={sticker.image} size={200} accessibilityLabel={sticker.name} />
            </Animated.View>
          </View>
          <AppText variant="button" align="center">
            {sticker.name}
          </AppText>
          <AppText variant="caption" align="center" color={colors.textMuted}>
            {`Thưởng khi ${description.charAt(0).toLowerCase()}${description.slice(1)}`}
          </AppText>
        </View>
      </View>
      <View style={styles.mascotRow}>
        {mascot ? <ContentImage path={mascot} size={96} /> : null}
        <View style={styles.bubble}>
          <AppText variant="counter">Bé giỏi quá!</AppText>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', gap: spacing.md },
  card: {
    width: 300,
    padding: spacing.md,
    gap: spacing.xs,
    alignItems: 'center',
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  halo: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.welcomeBottom,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: spacing.sm },
  bubble: {
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: radius.badge,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
  actions: { alignItems: 'center', gap: spacing.md },
  mainActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md },
  later: { minWidth: 160, height: sizes.touchMin, alignItems: 'center', justifyContent: 'center' },
});
