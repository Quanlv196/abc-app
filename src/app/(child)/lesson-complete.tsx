/**
 * Screen 09 — Hoàn thành bài (Figma `8:193`), basic version: cheering mascot, stars,
 * then onwards (next item, or the same game again) or back (map, or games hub). Opened with
 * `?id=` after a lesson and `?gameId=` after a game. Stickers and confetti arrive in P4.
 * Display only: the result was already saved before, so reloading adds nothing.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getFeedback, getGame, getLearningItem, getNextItem } from '@/content/content-loader';
import type { ChoiceGame, LearningItem } from '@/content/content-types';
import { AppButton } from '@/design-system/components/app-button';
import { ContentImage } from '@/design-system/components/content-image';
import { IconButton } from '@/design-system/components/icon-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { StarCounter } from '@/design-system/components/star-counter';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { playLessonDone } from '@/features/feedback/feedback-player';
import { gameHref } from '@/features/navigation/game-hrefs';
import { GAMES_HUB_HREF } from '@/features/navigation/index-route-hrefs';
import { itemHref, mapHref } from '@/features/navigation/learning-item-hrefs';

interface Finished {
  text: string;
  back: { label: string; go: () => void };
  next: { label: string; go: () => void };
}

function finishedLesson(item: LearningItem): Finished {
  const toMap = () => router.dismissTo(mapHref(item));
  const next = getNextItem(item);
  return {
    text: `Bé đã tô xong ${item.type === 'letter' ? `chữ ${item.char}` : `số ${item.digit}`}`,
    back: { label: 'Về bản đồ', go: toMap },
    // dismissTo reuses the item screen below in the stack, so lessons never pile up in it.
    next: { label: 'Tiếp tục', go: () => (next ? router.dismissTo(itemHref(next)) : toMap()) },
  };
}

function finishedGame(game: ChoiceGame): Finished {
  return {
    text: `Bé đã chơi xong ${game.title}`,
    back: { label: 'Về trò chơi', go: () => router.dismissTo(GAMES_HUB_HREF) },
    next: { label: 'Chơi lại', go: () => router.replace(gameHref(game)) }, // new screen = new questions
  };
}

export default function LessonCompleteScreen() {
  const { id, gameId, stars } = useLocalSearchParams<{ id?: string; gameId?: string; stars: string }>();
  const item = getLearningItem(id ?? '');
  const game = getGame(gameId ?? '');
  const finished = game ? finishedGame(game) : item ? finishedLesson(item) : undefined;
  const lessonDone = getFeedback().sets.lessonDone;
  const starsImage = lessonDone?.starImages?.[stars ?? ''];
  useScreenAudio(() => {
    if (finished && starsImage) playLessonDone(stars);
  });
  if (!finished || !starsImage) return <Redirect href="/home" />;
  const { text, back, next } = finished;

  return (
    <ScreenContainer
      footer={
        <View style={styles.actions}>
          <IconButton icon="home" onPress={back.go} accessibilityLabel={back.label} />
          <AppButton label={next.label} icon="play" minWidth={240} onPress={next.go} />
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
          {text}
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
