/**
 * Record a finished lesson on the ACTIVE profile (pure, idempotent per `sessionId`),
 * then update streak and stickers (`applyRewards`).
 */
import { applyRewards } from '@/features/rewards/apply-rewards';

import { applySessionOnce } from './apply-session-once';
import type { LessonStars, ProfileProgress, ProgressRoot } from './progress-types';

export interface LessonResult {
  sessionId: string;
  itemId: string;
  stars: LessonStars;
  mistakes: number;
  now: string; // ISO
}

export function applyLessonResult(root: ProgressRoot, result: LessonResult): ProgressRoot {
  const { sessionId, itemId, stars, mistakes, now } = result;
  return applySessionOnce(root, sessionId, (p) => {
    const best = p.lessons[itemId]?.bestStars ?? stars;
    const item = p.items[itemId] ?? { attempts: 0, mistakes: 0 };
    const finished: ProfileProgress = {
      ...p,
      totalStars: p.totalStars + stars,
      lessons: { ...p.lessons, [itemId]: { bestStars: best > stars ? best : stars, completedAt: now } },
      items: { ...p.items, [itemId]: { attempts: item.attempts + 1, mistakes: item.mistakes + mistakes } },
    };
    return applyRewards(finished, now);
  });
}
