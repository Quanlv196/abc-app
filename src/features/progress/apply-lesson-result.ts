/**
 * Record a finished lesson on the ACTIVE profile (pure). Idempotent: a `sessionId` that
 * was already applied changes nothing, so a double tap or re-render never adds stars twice.
 * P3 (games) and P4 (stickers) build on the same entry point.
 */
import { APPLIED_SESSIONS_LIMIT } from './progress-defaults';
import type { LessonStars, ProgressRoot } from './progress-types';

export interface LessonResult {
  sessionId: string;
  itemId: string;
  stars: LessonStars;
  mistakes: number;
  now: string; // ISO
}

export function newLessonSessionId(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function applyLessonResult(root: ProgressRoot, result: LessonResult): ProgressRoot {
  const { sessionId, itemId, stars, mistakes, now } = result;
  if (root.appliedSessions.includes(sessionId)) return root;
  if (!root.profiles.some((p) => p.profileId === root.activeProfileId)) return root;
  return {
    ...root,
    appliedSessions: [...root.appliedSessions, sessionId].slice(-APPLIED_SESSIONS_LIMIT),
    profiles: root.profiles.map((p) => {
      if (p.profileId !== root.activeProfileId) return p;
      const best = p.lessons[itemId]?.bestStars ?? stars;
      const item = p.items[itemId] ?? { attempts: 0, mistakes: 0 };
      return {
        ...p,
        totalStars: p.totalStars + stars,
        lessons: { ...p.lessons, [itemId]: { bestStars: best > stars ? best : stars, completedAt: now } },
        items: { ...p.items, [itemId]: { attempts: item.attempts + 1, mistakes: item.mistakes + mistakes } },
      };
    }),
  };
}
