/**
 * Screen 09 — Hoàn thành bài (Figma `8:193`), basic version: cheering mascot, stars,
 * "Tiếp tục" (next item by order) and "Về bản đồ". Stickers and confetti arrive in P4.
 * Display only: the result was already saved by the lesson, so reloading adds nothing.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getFeedback, getLearningItem, getNextItem } from '@/content/content-loader';
import { AppButton } from '@/design-system/components/app-button';
import { ContentImage } from '@/design-system/components/content-image';
import { IconButton } from '@/design-system/components/icon-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { StarCounter } from '@/design-system/components/star-counter';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { playLessonDone } from '@/features/feedback/feedback-player';
import { itemHref, mapHref } from '@/features/navigation/learning-item-hrefs';

export default function LessonCompleteScreen() {
  const { id, stars } = useLocalSearchParams<{ id: string; stars: string }>();
  const item = getLearningItem(id ?? '');
  const lessonDone = getFeedback().sets.lessonDone;
  const starsImage = lessonDone?.starImages?.[stars ?? ''];
  useScreenAudio(() => {
    if (item && starsImage) playLessonDone(stars);
  });
  if (!item || !starsImage) return <Redirect href="/home" />;

  const toMap = () => router.dismissTo(mapHref(item));
  const next = getNextItem(item);
  // dismissTo reuses the item screen below in the stack, so lessons never pile up in it.
  const toNext = () => (next ? router.dismissTo(itemHref(next)) : toMap());
  const name = item.type === 'letter' ? `chữ ${item.char}` : `số ${item.digit}`;

  return (
    <ScreenContainer
      footer={
        <View style={styles.actions}>
          <IconButton icon="home" onPress={toMap} accessibilityLabel="Về bản đồ" />
          <AppButton label="Tiếp tục" icon="play" minWidth={240} onPress={toNext} />
        </View>
      }
    >
      <View style={styles.counter}>
        <StarCounter />
      </View>
      <View style={styles.center}>
        {lessonDone?.image ? <ContentImage path={lessonDone.image.png} size={180} accessibilityLabel="Bạn linh vật reo hò" /> : null}
        <AppText variant="hero" align="center">
          Giỏi quá!
        </AppText>
        <ContentImage path={starsImage.png} size={240} accessibilityLabel={`${stars} ngôi sao`} />
        <AppText variant="body" color={colors.textMuted} align="center">
          Bé đã tô xong {name}
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  counter: { alignItems: 'flex-end' },
  center: { alignItems: 'center', gap: spacing.sm },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
