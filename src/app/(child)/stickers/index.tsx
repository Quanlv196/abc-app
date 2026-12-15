/**
 * Screen 12 — Bộ sưu tập (Figma `22:223`): all 35 stickers by category, "x/35". Figma's
 * category tabs are section titles here: one scroll shows everything, nothing small to hit.
 * Leaving the screen clears the "new" dots.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { getRewards, getStickers } from '@/content/content-loader';
import type { StickerDef } from '@/content/rewards-content-types';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { StickerCell } from '@/design-system/components/sticker-cell';
import { colors, radius, solidShadow, spacing, swatches } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { playFeedbackRef } from '@/features/feedback/feedback-player';
import { useActiveProfile, useProgressStore } from '@/features/progress/progress-store';

/** QA buttons of the dev server. `require` behind `__DEV__` keeps them out of the real build. */
const DevRewardActions = __DEV__
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('@/features/rewards/dev-reward-actions') as typeof import('@/features/rewards/dev-reward-actions')).DevRewardActions
  : null;

export default function StickerAlbumScreen() {
  const profile = useActiveProfile();
  useScreenAudio(() => playFeedbackRef('sfx.page-flip'));
  useFocusEffect(useCallback(() => () => useProgressStore.getState().markStickersSeen(), []));
  if (!profile) return null; // layout redirects

  const all = getStickers();
  const owned = new Map(profile.stickers.map((s) => [s.id, s]));

  const renderCell = (sticker: StickerDef) => {
    const mine = owned.get(sticker.id);
    return (
      <StickerCell
        key={sticker.id}
        name={sticker.name}
        image={mine ? sticker.image : sticker.lockedImage}
        state={!mine ? 'locked' : mine.seen ? 'seen' : 'new'}
        onPress={() => void speakRefs(['sticker.nameAudio'], { sticker })}
      />
    );
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Bộ sưu tập"
        right={
          <View style={styles.count} accessibilityLabel={`Đã có ${owned.size} trên ${all.length} sticker`}>
            <AppText variant="counter">{`${owned.size}/${all.length}`}</AppText>
          </View>
        }
      />
      {getRewards().categories.map(({ id, name, color }) => (
        <View key={id} style={styles.section}>
          <View style={[styles.chip, { backgroundColor: swatches[color].fill }]}>
            <AppText variant="body" color={color === 'yellow' ? colors.textPrimary : colors.white}>
              {name}
            </AppText>
          </View>
          <View style={styles.grid}>{all.filter((s) => s.category === id).map(renderCell)}</View>
        </View>
      ))}
      {DevRewardActions ? <DevRewardActions /> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  count: {
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
  section: { gap: spacing.md, marginTop: spacing.xs },
  chip: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 16, borderRadius: radius.pill },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
