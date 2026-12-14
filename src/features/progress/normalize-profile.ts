/**
 * Deep-default persisted data on EVERY hydrate: missing/invalid fields get defaults,
 * wrong types are replaced, unknown keys are dropped. Never throws on odd input.
 * (Shape errors that make the whole blob unusable are handled by the store's error path.)
 */
import { AVATAR_COLORS, createEmptyRoot, DEFAULT_PROFILE_NAME } from './progress-defaults';
import type { LessonStars, ProfileProgress, ProgressRoot } from './progress-types';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback: string): string => (typeof v === 'string' && v.length > 0 ? v : fallback);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function record<T>(v: unknown, map: (value: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isObj(v)) return out;
  for (const [key, value] of Object.entries(v)) {
    const mapped = map(value);
    if (mapped !== undefined) out[key] = mapped;
  }
  return out;
}

const countRecord = (v: unknown) => record(v, (x) => (typeof x === 'number' ? count(x) : undefined));
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function normalizeProfile(raw: unknown, index = 0): ProfileProgress | null {
  if (!isObj(raw) || typeof raw.profileId !== 'string' || raw.profileId.length === 0) return null;
  return {
    profileId: raw.profileId,
    name: str(raw.name, DEFAULT_PROFILE_NAME),
    avatarColor: str(raw.avatarColor, AVATAR_COLORS[index % AVATAR_COLORS.length]!),
    createdAt: str(raw.createdAt, new Date(0).toISOString()),
    totalStars: count(raw.totalStars),
    streakDays: count(raw.streakDays),
    lastActiveDate: strOrNull(raw.lastActiveDate),
    lessons: record(raw.lessons, (l) => {
      if (!isObj(l) || ![1, 2, 3].includes(l.bestStars as number)) return undefined;
      return { bestStars: l.bestStars as LessonStars, completedAt: str(l.completedAt, new Date(0).toISOString()) };
    }),
    stickers: (Array.isArray(raw.stickers) ? raw.stickers : [])
      .filter((s): s is Obj => isObj(s) && typeof s.id === 'string')
      .map((s) => ({ id: s.id as string, unlockedAt: str(s.unlockedAt, new Date(0).toISOString()), seen: s.seen === true })),
    pendingCelebrations: strings(raw.pendingCelebrations),
    items: record(raw.items, (i) => (isObj(i) ? { attempts: count(i.attempts), mistakes: count(i.mistakes) } : undefined)),
    confusions: countRecord(raw.confusions),
    traceDifficulty: raw.traceDifficulty === 'easy' ? 'easy' : 'normal',
  };
}

export function normalizeRoot(raw: unknown): ProgressRoot {
  const base = createEmptyRoot();
  if (!isObj(raw)) return base;
  const seen = new Set<string>();
  const profiles = (Array.isArray(raw.profiles) ? raw.profiles : [])
    .map((p, i) => normalizeProfile(p, i))
    .filter((p): p is ProfileProgress => p !== null && !seen.has(p.profileId) && Boolean(seen.add(p.profileId)));
  const active = typeof raw.activeProfileId === 'string' && seen.has(raw.activeProfileId) ? raw.activeProfileId : null;
  const settings = isObj(raw.settings) ? raw.settings : {};
  const device = isObj(raw.device) ? raw.device : {};
  const gate = isObj(raw.parentGate) ? raw.parentGate : {};
  const limit = numOrNull(settings.dailyLimitMinutes);
  return {
    activeProfileId: active,
    profiles,
    settings: {
      dailyLimitMinutes: limit !== null && limit > 0 ? limit : null,
      sfxEnabled: settings.sfxEnabled !== false,
    },
    device: { dailySeconds: countRecord(device.dailySeconds), extraSeconds: countRecord(device.extraSeconds) },
    appliedSessions: strings(raw.appliedSessions),
    parentGate: { fails: count(gate.fails), cooldownUntil: numOrNull(gate.cooldownUntil) },
    lastBackupAt: strOrNull(raw.lastBackupAt),
  };
}
