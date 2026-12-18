/**
 * Hrefs derived from a game (the hub itself: `GAMES_HUB_HREF` in index-route-hrefs).
 */
import type { Href } from 'expo-router';

import type { PlayableGame } from '@/content/content-types';

export function gameHref(game: PlayableGame): Href {
  const params = { gameId: game.id };
  // A switch, so a new game type without a screen fails `tsc` here.
  switch (game.type) {
    case 'listen_choose':
      return { pathname: '/games/listen-choose', params };
    case 'count_choose':
      return { pathname: '/games/count-choose', params };
    case 'find_object':
      return { pathname: '/games/find-object', params };
    case 'build_picture':
      return { pathname: '/games/build-picture', params };
  }
}

/** Screen 09 after a game. */
export function gameCompleteHref(game: PlayableGame, stars: number): Href {
  return { pathname: '/lesson-complete', params: { gameId: game.id, stars } };
}
