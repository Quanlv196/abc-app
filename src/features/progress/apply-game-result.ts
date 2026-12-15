/**
 * Record a finished game on the ACTIVE profile (pure, idempotent per `sessionId`): adds the
 * earned stars, then updates streak and stickers (`applyRewards`). Mistakes are NOT here,
 * each wrong pick was already saved when it happened (`recordConfusion`). A game is not a
 * lesson: `lessons` stays as it was.
 */
import { applyRewards } from '@/features/rewards/apply-rewards';

import { applySessionOnce } from './apply-session-once';
import type { LessonStars, ProgressRoot } from './progress-types';

export interface GameResult {
  sessionId: string;
  stars: LessonStars;
  now: string; // ISO
}

export function applyGameResult(root: ProgressRoot, { sessionId, stars, now }: GameResult): ProgressRoot {
  return applySessionOnce(root, sessionId, (p) => applyRewards({ ...p, totalStars: p.totalStars + stars }, now));
}
