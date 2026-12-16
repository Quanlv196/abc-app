/**
 * Which stickers a profile has earned, from the `unlock` rules of rewards.json (pure).
 * Only lessons that still exist in the content count. An unknown rule type (newer content
 * package) never unlocks and is logged.
 */
import type { StickerDef, StickerUnlock } from '@/content/rewards-content-types';
import { diag } from '@/features/diagnostics/diag-log';
import type { ProfileProgress } from '@/features/progress/progress-types';

export interface RewardsCatalog {
  stickers: readonly StickerDef[]; // sorted by `order`
  letterIds: readonly string[];
  numberIds: readonly string[];
  shapeIds: readonly string[];
}

/** `ids` empty = content failed to load, not "everything learned". */
function allCompleted(p: ProfileProgress, ids: readonly string[]): boolean {
  return ids.length > 0 && ids.every((id) => p.lessons[id]);
}

function isEarned(unlock: StickerUnlock, p: ProfileProgress, { letterIds, numberIds, shapeIds }: RewardsCatalog): boolean {
  const lessons = [...letterIds, ...numberIds, ...shapeIds].flatMap((id) => p.lessons[id] ?? []);
  switch (unlock.type) {
    case 'lesson_completed':
      return (p.lessons[unlock.lessonId]?.bestStars ?? 0) >= (unlock.minStars ?? 1);
    case 'lessons_completed':
      return lessons.length >= unlock.count;
    case 'all_numbers_completed':
      return allCompleted(p, numberIds);
    case 'all_letters_completed':
      return allCompleted(p, letterIds);
    case 'all_shapes_completed':
      return allCompleted(p, shapeIds);
    case 'streak_days':
      return p.streakDays >= unlock.count;
    case 'three_star_lessons':
      return lessons.filter((l) => l.bestStars === 3).length >= unlock.count;
    case 'total_stars':
      return p.totalStars >= unlock.count;
    default:
      diag('unknown sticker unlock type', (unlock as { type: unknown }).type);
      return false;
  }
}

/** Ids of earned stickers the profile does not have yet, in content order. */
export function evaluateNewStickers(p: ProfileProgress, catalog: RewardsCatalog): string[] {
  const owned = new Set(p.stickers.map((s) => s.id));
  return catalog.stickers.filter((s) => !owned.has(s.id) && isEarned(s.unlock, p, catalog)).map((s) => s.id);
}
