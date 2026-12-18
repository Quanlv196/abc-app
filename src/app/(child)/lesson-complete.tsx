/**
 * Screen 09 — Hoàn thành bài (Figma `8:193`): falling confetti, badge, cheering mascot, stars. While
 * a new sticker waits the main button is "Mở quà" (13), offered once: back from there (also
 * after "Để sau"), or without a gift, it goes onwards (next item, or the same game again).
 * Home icon: map, or games hub. Opened with `?id=` after a lesson, `?gameId=` after a game.
 * Display only: the result was already saved before, so reloading adds nothing.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getFeedback, getGame, getLearningItem, getNextItem } from '@/content/content-loader';
import type { LearningItem, PlayableGame } from '@/content/content-types';
import { AppButton } from '@/design-system/components/app-button';
import { ContentImage } from '@/design-system/components/content-image';
import { FallingConfetti } from '@/design-system/components/falling-confetti';
import { IconButton } from '@/design-system/components/icon-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { StarCounter } from '@/design-system/components/star-counter';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { playLessonDone } from '@/features/feedback/feedback-player';
import { itemInSentence } from '@/features/learning-item/item-labels';
import { gameHref } from '@/features/navigation/game-hrefs';
import { GAMES_HUB_HREF, NEW_STICKER_HREF } from '@/features/navigation/index-route-hrefs';
import { itemHref, mapHref } from '@/features/navigation/learning-item-hrefs';
import { useActiveProfile } from '@/features/progress/progress-store';
import { celebrationHead } from '@/features/rewards/celebration-queue';

interface Finished {
  text: string;
  back: { label: string; go: () => void };
  next: { label: string; go: () => void };
}

function finishedLesson(item: LearningItem): Finished {
  const toMap = () => router.dismissTo(mapHref(item));
  const next = getNextItem(item);
  return {
    text: `Bé đã tô xong ${itemInSentence(item)}`,
    back: { label: 'Về bản đồ', go: toMap },
    // dismissTo reuses the item screen below in the stack, so lessons never pile up in it.
    next: { label: 'Tiếp tục', go: () => (next ? router.dismissTo(itemHref(next)) : toMap()) },
  };
}

function finishedGame(game: PlayableGame): Finished {
  return {
    text: `Bé đã chơi xong ${game.title}`,
    back: { label: 'Về trò chơi', go: () => router.dismissTo(GAMES_HUB_HREF) },
    next: { label: 'Chơi lại', go: () => router.replace(gameHref(game)) }, // new screen = new questions, another picture
  };
}

export default function LessonCompleteScreen() {
  const { id, gameId, stars } = useLocalSearchParams<{ id?: string; gameId?: string; stars: string }>();
  const item = getLearningItem(id ?? '');
  const game = getGame(gameId ?? '');
  const finished = game ? finishedGame(game) : item ? finishedLesson(item) : undefined;
  const lessonDone = getFeedback().sets.lessonDone;
  const starsImage = lessonDone?.starImages?.[stars ?? ''];
  const badge = lessonDone?.badges?.[0];
  const profile = useActiveProfile();
  const celebrated = useRef(false);
  const [returned, setReturned] = useState(false);
  const offerGift = !returned && profile !== undefined && celebrationHead(profile) !== undefined;
  useScreenAudio(() => {
    if (!finished || !starsImage) return;
    if (celebrated.current) {
      // Back from the gift: no second fanfare. The button changes only now, not on the press:
      // the second tap of a double tap on "Mở quà" would hit "Tiếp tục" and skip the gift.
      setReturned(true);
      return;
    }
    celebrated.current = true;
    playLessonDone(stars);
  });
  if (!finished || !starsImage) return <Redirect href="/home" />;
  const { text, back, next } = finished;

  return (
    <ScreenContainer
      overlay={returned ? null : <FallingConfetti />} // back from the gift: no second shower
      footer={
        <View style={styles.actions}>
          <IconButton icon="home" onPress={back.go} accessibilityLabel={back.label} />
          {offerGift ? (
            <AppButton label="Mở quà" icon="star" swatch="pink" minWidth={240} onPress={() => router.push(NEW_STICKER_HREF)} />
          ) : (
            <AppButton label={next.label} icon="play" minWidth={240} onPress={next.go} />
          )}
        </View>
      }
    >
      <View style={styles.counter}>
        <StarCounter />
      </View>
      <View style={styles.center}>
        {badge ? <ContentImage path={badge.png} size={224} style={styles.badge} accessibilityLabel={badge.text} /> : null}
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
  badge: { height: 84 }, // 640×240 picture
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
