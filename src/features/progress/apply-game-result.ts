/**
 * Record a finished game on the ACTIVE profile (pure, idempotent per `sessionId`): adds the
 * earned stars. Mistakes are NOT here, each wrong pick was already saved when it happened
 * (`recordConfusion`). A game is not a lesson: `lessons` stays as it was.
 */
import { applySessionOnce } from './apply-session-once';
import type { LessonStars, ProgressRoot } from './progress-types';

export interface GameResult {
  sessionId: string;
  stars: LessonStars;
}

export function applyGameResult(root: ProgressRoot, { sessionId, stars }: GameResult): ProgressRoot {
  return applySessionOnce(root, sessionId, (p) => ({ ...p, totalStars: p.totalStars + stars }));
}
