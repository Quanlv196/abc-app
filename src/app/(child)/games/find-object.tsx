/**
 * Screen 16 — Tìm đồ vật (mockup `16-tim-do-vat`, `?gameId=`; layout of screen 08): the shape
 * and "Đồ vật nào có hình tam giác?", 3 object cards. A right pick reads the object's
 * sentence ("Nón lá có hình tam giác."), which the card above then shows.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getGame } from '@/content/content-loader';
import type { FindObjectGame } from '@/content/content-types';
import { ContentImage } from '@/design-system/components/content-image';
import { SpeakerButton } from '@/design-system/components/speaker-button';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { GameScreenFrame } from '@/features/games/components/game-screen-frame';
import { useGameSession } from '@/features/games/use-game-session';
import { itemInSentence } from '@/features/learning-item/item-labels';
import { gameCompleteHref } from '@/features/navigation/game-hrefs';
import { GAMES_HUB_HREF } from '@/features/navigation/index-route-hrefs';

export default function FindObjectScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const game = getGame(gameId ?? '');
  if (game?.type !== 'find_object') return <Redirect href={GAMES_HUB_HREF} />;
  return <FindObject key={game.id} game={game} />;
}

function FindObject({ game }: { game: FindObjectGame }) {
  const session = useGameSession(game, (stars) => router.replace(gameCompleteHref(game, stars)));
  const { target, objects } = session.round;
  const answer = objects?.[target.id];
  const text = session.state.answered && answer ? answer.audio.text : `Đồ vật nào có ${itemInSentence(target)}?`;
  return (
    <GameScreenFrame session={session} question="Bé chạm vào đồ vật nhé!">
      <View style={styles.card}>
        {target.type === 'shape' ? <ContentImage path={target.image.png} size={140} accessibilityLabel={target.name} /> : null}
        <AppText variant="button" align="center">
          {text}
        </AppText>
        <SpeakerButton onPress={session.repeatPrompt} size={72} />
      </View>
    </GameScreenFrame>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
});
