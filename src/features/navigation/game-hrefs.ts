/**
 * Hrefs derived from a game (the hub itself: `GAMES_HUB_HREF` in index-route-hrefs).
 */
import type { Href } from 'expo-router';

import type { ChoiceGame } from '@/content/content-types';

export function gameHref(game: ChoiceGame): Href {
  const pathname = game.type === 'listen_choose' ? '/games/listen-choose' : '/games/count-choose';
  return { pathname, params: { gameId: game.id } };
}

/** Screen 09 after a game. */
export function gameCompleteHref(game: ChoiceGame, stars: number): Href {
  return { pathname: '/lesson-complete', params: { gameId: game.id, stars } };
}
