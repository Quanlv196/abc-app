/**
 * Persisted progress schema v1 (aligned with content/collection.json, minus
 * `starsTowardBonus`). RULE: any shape change → bump PROGRESS_VERSION + add a golden
 * fixture test (`fixtures/progress-v<N>.json`) + write `migrate`.
 */
export const PROGRESS_VERSION = 1;
export const PROGRESS_STORAGE_KEY = 'abc-progress';

export type LessonStars = 1 | 2 | 3;

export interface ProfileProgress {
  profileId: string;
  name: string;
  avatarColor: string;
  createdAt: string; // ISO
  totalStars: number;
  streakDays: number;
  lastActiveDate: string | null; // YYYY-MM-DD (local)
  lessons: Record<string, { bestStars: LessonStars; completedAt: string }>;
  stickers: { id: string; unlockedAt: string; seen: boolean }[];
  pendingCelebrations: string[];
  items: Record<string, { attempts: number; mistakes: number }>;
  confusions: Record<string, number>; // "target|picked" → count (P3)
  traceDifficulty: 'normal' | 'easy';
}

export interface ProgressRoot {
  activeProfileId: string | null;
  profiles: ProfileProgress[];
  settings: { dailyLimitMinutes: number | null; sfxEnabled: boolean };
  /** Usage time is per DEVICE (not per profile). Keys are local date keys. */
  device: { dailySeconds: Record<string, number>; extraSeconds: Record<string, number> };
  appliedSessions: string[]; // ring buffer (P2–P4 idempotency)
  parentGate: { fails: number; cooldownUntil: number | null }; // P5
  lastBackupAt: string | null; // P5
}

/** Ids that still exist in the bundled content — used to drop stale references. */
export interface KnownContentIds {
  lessons: ReadonlySet<string>;
  stickers: ReadonlySet<string>;
  items: ReadonlySet<string>;
}
