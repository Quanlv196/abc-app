/**
 * Screen 03 — Trang chủ (Figma `6:83`): greeting header, mascot question bubble and the
 * 5 entries: Chữ cái (04), Số (numbers map), Hình dạng (14), Trò chơi (hub), Sticker (12, or 13 while a new
 * sticker waits; home opens 13 by itself once per child and app session). Parent button → gate (10).
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/design-system/components/app-icon';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { IconButton } from '@/design-system/components/icon-button';
import { ProfileAvatar } from '@/design-system/components/profile-avatar';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { StarCounter } from '@/design-system/components/star-counter';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { getLetters, getNumbers, getShapeLevels, getShapes, getStickers } from '@/content/content-loader';
import { speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { HomeEntryCard } from '@/features/home/home-entry-card';
import {
  GAMES_HUB_HREF,
  LETTERS_MAP_HREF,
  NEW_STICKER_HREF,
  NUMBERS_MAP_HREF,
  SHAPES_MAP_HREF,
  STICKER_ALBUM_HREF,
} from '@/features/navigation/index-route-hrefs';
import { parentGateHref } from '@/features/parent-gate/parent-gate-next';
import { useActiveProfile } from '@/features/progress/progress-store';
import { celebrationHead, takeAutoOpenTurn } from '@/features/rewards/celebration-queue';

export default function HomeScreen() {
  const profile = useActiveProfile();
  const giftWaiting = profile !== undefined && celebrationHead(profile) !== undefined;
  useScreenAudio(() => {
    if (giftWaiting && takeAutoOpenTurn(profile.profileId)) {
      router.push(NEW_STICKER_HREF);
      return;
    }
    void speakRefs(['prompts.home-question']);
  });
  if (!profile) return null; // layout redirects

  const letters = getLetters();
  const numbers = getNumbers();
  const learnedLetters = letters.filter((l) => profile.lessons[l.id]).length;
  const learnedNumbers = numbers.filter((n) => profile.lessons[n.id]).length;
  const shapes = getShapes();
  const learnedShapes = shapes.filter((s) => profile.lessons[s.id]).length;
  const stickerCount = getStickers().length;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <ProfileAvatar name={profile.name} color={profile.avatarColor} size={56} />
        <AppText variant="button" style={styles.greeting} numberOfLines={1}>
          Chào {profile.name}!
        </AppText>
        <StarCounter />
        <IconButton icon="parent" onPress={() => router.push(parentGateHref('report'))} accessibilityLabel="Khu phụ huynh" />
      </View>

      <View style={styles.mascotRow}>
        <ContentImage path={MASCOT.happy} size={96} />
        <View style={styles.bubble}>
          <AppText variant="body">Hôm nay mình học gì nào?</AppText>
        </View>
      </View>

      <HomeEntryCard
        title="Chữ cái"
        subtitle={`${learnedLetters} / ${letters.length} chữ`}
        progress={learnedLetters / Math.max(1, letters.length)}
        accent={colors.orange}
        art={<AppText variant="hero" color={colors.orange}>Aa</AppText>}
        onPress={() => router.push(LETTERS_MAP_HREF)}
      />
      <HomeEntryCard
        title="Số"
        subtitle={`${learnedNumbers} / ${numbers.length} số`}
        progress={learnedNumbers / Math.max(1, numbers.length)}
        accent={colors.blue}
        art={<AppText variant="hero" color={colors.blue}>123</AppText>}
        onPress={() => router.push(NUMBERS_MAP_HREF)}
      />
      <HomeEntryCard
        title="Hình dạng"
        subtitle={`${learnedShapes} / ${shapes.length} hình`}
        progress={learnedShapes / Math.max(1, shapes.length)}
        accent={colors.yellow}
        art={<ShapesArt />}
        onPress={() => router.push(SHAPES_MAP_HREF)}
      />
      <HomeEntryCard
        title="Trò chơi"
        subtitle="Nghe và chọn, đếm số"
        accent={colors.green}
        art={<ArtBlock color={colors.green} shadow={colors.greenShadow} icon="play" />}
        onPress={() => router.push(GAMES_HUB_HREF)}
      />
      <HomeEntryCard
        title="Sticker"
        subtitle={`${profile.stickers.length} / ${stickerCount} sticker`}
        progress={profile.stickers.length / Math.max(1, stickerCount)}
        accent={colors.pink}
        art={<ArtBlock color={colors.pink} shadow={colors.pinkShadow} icon="star" />}
        hasNew={giftWaiting || profile.stickers.some((s) => !s.seen)}
        onPress={() => router.push(giftWaiting ? NEW_STICKER_HREF : STICKER_ALBUM_HREF)}
      />
    </ScreenContainer>
  );
}

/** The first group of shapes, 2×2. */
function ShapesArt() {
  const firstShapes = getShapeLevels()[0]?.shapes.slice(0, 4) ?? [];
  return (
    <View style={styles.shapesArt}>
      {firstShapes.map((s) => (
        <ContentImage key={s.id} path={s.image.png} size={44} />
      ))}
    </View>
  );
}

function ArtBlock({ color, shadow, icon }: { color: string; shadow: string; icon: 'play' | 'star' }) {
  return (
    <View style={[styles.artBlock, { backgroundColor: color, boxShadow: solidShadow(5, shadow) }]}>
      <AppIcon name={icon} size={48} color={colors.white} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greeting: { flex: 1 },
  mascotRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bubble: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: radius.badge,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
  shapesArt: { width: 96, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  artBlock: { width: 96, height: 96, borderRadius: radius.decoTile, alignItems: 'center', justifyContent: 'center' },
});
