/**
 * Hrefs derived from a game (the hub itself: `GAMES_HUB_HREF` in index-route-hrefs).
 */
import type { Href } from 'expo-router';

import type { ChoiceGame } from '@/content/content-types';

export function gameHref(game: ChoiceGame): Href {
  const params = { gameId: game.id };
  // A switch, so a new game type without a screen fails `tsc` here.
  switch (game.type) {
    case 'listen_choose':
      return { pathname: '/games/listen-choose', params };
    case 'count_choose':
      return { pathname: '/games/count-choose', params };
    case 'find_object':
      return { pathname: '/games/find-object', params };
  }
}

/** Screen 09 after a game. */
export function gameCompleteHref(game: ChoiceGame, stars: number): Href {
  return { pathname: '/lesson-complete', params: { gameId: game.id, stars } };
}
