/**
 * Default values for a fresh install and new profiles.
 */
import type { ProfileProgress, ProgressRoot } from './progress-types';

/** Avatar ring colours (design tokens: orange, blue, green — max 3 profiles). */
export const AVATAR_COLORS = ['#FF8A3D', '#4DA3FF', '#5CC46E'] as const;
export const MAX_PROFILES = 3;
export const DEFAULT_PROFILE_NAME = 'Bé';
export const APPLIED_SESSIONS_LIMIT = 20;

export function createEmptyRoot(): ProgressRoot {
  return {
    activeProfileId: null,
    profiles: [],
    settings: { dailyLimitMinutes: null, sfxEnabled: true },
    device: { dailySeconds: {}, extraSeconds: {} },
    appliedSessions: [],
    parentGate: { fails: 0, cooldownUntil: null },
    lastBackupAt: null,
  };
}

export function createProfileProgress(
  profileId: string,
  name: string,
  avatarColor: string,
  createdAt: string,
): ProfileProgress {
  return {
    profileId,
    name,
    avatarColor,
    createdAt,
    totalStars: 0,
    streakDays: 0,
    lastActiveDate: null,
    lessons: {},
    stickers: [],
    pendingCelebrations: [],
    items: {},
    confusions: {},
    traceDifficulty: 'normal',
  };
}
