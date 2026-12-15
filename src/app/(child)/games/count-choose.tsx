/**
 * Đếm và chọn (`?gameId=`; same layout as screen 08): count the pictures, pick the number.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { getGame, getPrompt } from '@/content/content-loader';
import type { CountChooseGame } from '@/content/content-types';
import { SpeakerButton } from '@/design-system/components/speaker-button';
import { CountObjectsGrid } from '@/features/games/components/count-objects-grid';
import { GameScreenFrame } from '@/features/games/components/game-screen-frame';
import { useGameSession } from '@/features/games/use-game-session';
import { gameCompleteHref } from '@/features/navigation/game-hrefs';
import { GAMES_HUB_HREF } from '@/features/navigation/index-route-hrefs';

export default function CountChooseScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const game = getGame(gameId ?? '');
  if (game?.type !== 'count_choose') return <Redirect href={GAMES_HUB_HREF} />;
  return <CountChoose key={game.id} game={game} />;
}

function CountChoose({ game }: { game: CountChooseGame }) {
  const session = useGameSession(game, (stars) => router.replace(gameCompleteHref(game, stars)));
  const { target } = session.round;
  return (
    <GameScreenFrame session={session} question={getPrompt('count-and-choose')?.text ?? ''}>
      {target.type === 'number' && target.countObject ? (
        <CountObjectsGrid count={target.value} object={target.countObject} />
      ) : null}
      <SpeakerButton onPress={session.repeatPrompt} size={72} />
    </GameScreenFrame>
  );
}
