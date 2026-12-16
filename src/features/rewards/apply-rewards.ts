/**
 * Rewards step of a finished lesson or game (pure): streak first, then new stickers, which
 * also queue for the celebration screen (13). Runs INSIDE applyLessonResult/applyGameResult,
 * so it shares their once-per-session guarantee.
 */
import { getLetters, getNumbers, getShapes, getStickers } from '@/content/content-loader';
import { localDateKey } from '@/features/progress/local-date-key';
import type { ProfileProgress } from '@/features/progress/progress-types';

import { evaluateNewStickers, type RewardsCatalog } from './sticker-unlock-rules';
import { nextStreak } from './streak-rules';

function bundledCatalog(): RewardsCatalog {
  return {
    stickers: getStickers(),
    letterIds: getLetters().map((l) => l.id),
    numberIds: getNumbers().map((n) => n.id),
    shapeIds: getShapes().map((s) => s.id),
  };
}

/** `profile` already holds the stars and lesson of the result; `now` is an ISO time. */
export function applyRewards(profile: ProfileProgress, now: string, catalog = bundledCatalog()): ProfileProgress {
  const today = localDateKey(new Date(now));
  const active: ProfileProgress = {
    ...profile,
    streakDays: nextStreak(profile.streakDays, profile.lastActiveDate, today),
    lastActiveDate: today,
  };
  const earned = evaluateNewStickers(active, catalog);
  if (earned.length === 0) return active;
  return {
    ...active,
    stickers: [...active.stickers, ...earned.map((id) => ({ id, unlockedAt: now, seen: false }))],
    pendingCelebrations: [...active.pendingCelebrations, ...earned],
  };
}
