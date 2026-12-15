/**
 * Screen 08 — Nghe và chọn (Figma `7:214`), for letters or numbers (`?gameId=`).
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { getGame } from '@/content/content-loader';
import type { ListenChooseGame } from '@/content/content-types';
import { SpeakerButton } from '@/design-system/components/speaker-button';
import { GameScreenFrame } from '@/features/games/components/game-screen-frame';
import { useGameSession } from '@/features/games/use-game-session';
import { gameCompleteHref } from '@/features/navigation/game-hrefs';
import { GAMES_HUB_HREF } from '@/features/navigation/index-route-hrefs';

const SPEAKER_SIZE = 140;

export default function ListenChooseScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const game = getGame(gameId ?? '');
  if (game?.type !== 'listen_choose') return <Redirect href={GAMES_HUB_HREF} />;
  return <ListenChoose key={game.id} game={game} />;
}

function ListenChoose({ game }: { game: ListenChooseGame }) {
  const session = useGameSession(game, (stars) => router.replace(gameCompleteHref(game, stars)));
  const { target } = session.round;
  const question = target.type === 'letter' ? `Chữ nào là “${target.char}”?` : `Số nào là “${target.word}”?`;
  return (
    <GameScreenFrame session={session} question={question}>
      <SpeakerButton onPress={session.repeatPrompt} size={SPEAKER_SIZE} />
    </GameScreenFrame>
  );
}
