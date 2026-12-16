/**
 * Pure reducers over ProgressRoot (no I/O, no store). The zustand store wraps these.
 * Each returns the SAME root object when nothing changes (cheap equality for React).
 */
import { AVATAR_COLORS, createEmptyRoot, createProfileProgress, DEFAULT_PROFILE_NAME, MAX_PROFILES } from './progress-defaults';
import type { ProfileProgress, ProgressRoot } from './progress-types';

export interface NewProfileInput {
  profileId: string;
  name?: string;
  now: string; // ISO
}

/** Add a profile (max 3) with the first unused avatar colour. No-op if full or id taken. */
export function createProfile(root: ProgressRoot, input: NewProfileInput): ProgressRoot {
  if (root.profiles.length >= MAX_PROFILES) return root;
  if (root.profiles.some((p) => p.profileId === input.profileId)) return root;
  const used = new Set(root.profiles.map((p) => p.avatarColor));
  const color = AVATAR_COLORS.find((c) => !used.has(c)) ?? AVATAR_COLORS[0];
  const name = input.name?.trim() || DEFAULT_PROFILE_NAME;
  const profile = createProfileProgress(input.profileId, name, color, input.now);
  return { ...root, profiles: [...root.profiles, profile] };
}

/** Fresh install ONLY (storage truly empty): one default "Bé" profile, active. */
export function createFreshInstallRoot(profileId: string, now: string): ProgressRoot {
  const root = createProfile(createEmptyRoot(), { profileId, now });
  return selectProfile(root, profileId);
}

export function selectProfile(root: ProgressRoot, profileId: string): ProgressRoot {
  if (root.activeProfileId === profileId) return root;
  if (!root.profiles.some((p) => p.profileId === profileId)) return root;
  return { ...root, activeProfileId: profileId };
}

export function updateActiveProfile(root: ProgressRoot, update: (p: ProfileProgress) => ProfileProgress): ProgressRoot {
  const active = root.profiles.find((p) => p.profileId === root.activeProfileId);
  const updated = active && update(active);
  if (!updated || updated === active) return root;
  return { ...root, profiles: root.profiles.map((p) => (p === active ? updated : p)) };
}

/** Count one attempt on an item for the ACTIVE profile (mistake when `correct` is false). */
export function recordItemAttempt(root: ProgressRoot, itemId: string, correct: boolean): ProgressRoot {
  return updateActiveProfile(root, (p) => {
    const prev = p.items[itemId] ?? { attempts: 0, mistakes: 0 };
    const next = { attempts: prev.attempts + 1, mistakes: prev.mistakes + (correct ? 0 : 1) };
    return { ...p, items: { ...p.items, [itemId]: next } };
  });
}

/**
 * A wrong pick in a game: the child was asked for `target` and touched `picked`. Counts the
 * pair and one mistake on the target. Not an attempt: the round is still running, it counts
 * as one attempt when answered (like a traced lesson: 1 attempt, N mistakes).
 */
export function recordConfusion(root: ProgressRoot, target: string, picked: string): ProgressRoot {
  return updateActiveProfile(root, (p) => {
    const pair = `${target}|${picked}`;
    const item = p.items[target] ?? { attempts: 0, mistakes: 0 };
    return {
      ...p,
      confusions: { ...p.confusions, [pair]: (p.confusions[pair] ?? 0) + 1 },
      items: { ...p.items, [target]: { ...item, mistakes: item.mistakes + 1 } },
    };
  });
}

/** Delete a profile and all its progress. When it was active, the first one left takes over. */
export function deleteProfile(root: ProgressRoot, profileId: string): ProgressRoot {
  const profiles = root.profiles.filter((p) => p.profileId !== profileId);
  if (profiles.length === root.profiles.length) return root;
  const activeProfileId = root.activeProfileId === profileId ? (profiles[0]?.profileId ?? null) : root.activeProfileId;
  return { ...root, profiles, activeProfileId };
}

export function setTraceDifficulty(root: ProgressRoot, profileId: string, traceDifficulty: ProfileProgress['traceDifficulty']): ProgressRoot {
  const profile = root.profiles.find((p) => p.profileId === profileId);
  if (!profile || profile.traceDifficulty === traceDifficulty) return root;
  return { ...root, profiles: root.profiles.map((p) => (p === profile ? { ...p, traceDifficulty } : p)) };
}

export function updateSettings(root: ProgressRoot, patch: Partial<ProgressRoot['settings']>): ProgressRoot {
  const settings = { ...root.settings, ...patch };
  const { dailyLimitMinutes, sfxEnabled } = root.settings;
  if (settings.dailyLimitMinutes === dailyLimitMinutes && settings.sfxEnabled === sfxEnabled) return root;
  return { ...root, settings };
}

/** Whole seconds only: normalize rounds stored counts down, so fractions would be lost. */
export function addUsageSeconds(root: ProgressRoot, dateKey: string, seconds: number): ProgressRoot {
  if (seconds <= 0) return root;
  const dailySeconds = { ...root.device.dailySeconds, [dateKey]: (root.device.dailySeconds[dateKey] ?? 0) + seconds };
  return { ...root, device: { ...root.device, dailySeconds } };
}

/**
 * Give `minutes` more on this day, on top of what is left. Nothing left = counted from now:
 * time already used beyond the limit (a lesson that was allowed to finish) is not taken off
 * the extension. So a child never gets less than `minutes`. No-op without a limit.
 */
export function extendToday(root: ProgressRoot, dateKey: string, minutes: number): ProgressRoot {
  const limit = root.settings.dailyLimitMinutes;
  if (limit === null) return root;
  const { dailySeconds, extraSeconds } = root.device;
  const overLimit = (dailySeconds[dateKey] ?? 0) - limit * 60;
  const extra = Math.max(extraSeconds[dateKey] ?? 0, overLimit) + minutes * 60;
  return { ...root, device: { ...root.device, extraSeconds: { ...extraSeconds, [dateKey]: extra } } };
}
