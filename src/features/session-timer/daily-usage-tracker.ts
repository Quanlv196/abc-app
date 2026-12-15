/**
 * Pure rules of the daily time limit (per DEVICE, off by default) and the clock that turns
 * foreground time into whole seconds of usage.
 */
import type { ProgressRoot } from '@/features/progress/progress-types';

/** Longer silence between two ticks = the page was frozen, nobody was playing. */
const MAX_GAP_MS = 10_000;
const FLUSH_SECONDS = 15;
/** A lesson or game running when the time is up may go on this long. */
const GRACE_SECONDS = 180;

/** Milliseconds to count between two ticks. */
export function accumulate(last: number | null, now: number, maxGap = MAX_GAP_MS): number {
  return last === null || now <= last ? 0 : Math.min(now - last, maxGap);
}

function secondsOverLimit({ settings, device }: ProgressRoot, dateKey: string): number {
  if (settings.dailyLimitMinutes === null) return -Infinity;
  const allowed = settings.dailyLimitMinutes * 60 + (device.extraSeconds[dateKey] ?? 0);
  return (device.dailySeconds[dateKey] ?? 0) - allowed;
}

export function isLimitReached(root: ProgressRoot, dateKey: string): boolean {
  return secondsOverLimit(root, dateKey) >= 0;
}

/**
 * Soft limit: a running activity may finish first. The grace is measured in usage, not wall
 * time, so it needs no timer and a reload cannot start it again.
 */
export function mustRestNow(root: ProgressRoot, dateKey: string, inActivity: boolean): boolean {
  return secondsOverLimit(root, dateKey) >= (inActivity ? GRACE_SECONDS : 0);
}

/** Screens the child may finish: tracing, a game, and the celebration that follows. */
export function isActivityPath(pathname: string): boolean {
  return /^\/(trace\/.+|games\/.+|lesson-complete|stickers\/new)$/.test(pathname);
}

export interface UsageTracker {
  /** Start or continue counting from `now`. */
  resume(now: number): void;
  tick(now: number): void;
  /** Count up to `now`, stop, and hand over everything not flushed yet. */
  pause(now: number): void;
}

/** `flush` gets whole seconds, every ~15 s and on pause; the rest is carried over. */
export function createUsageTracker(flush: (seconds: number) => void): UsageTracker {
  let last: number | null = null;
  let pendingMs = 0;

  const count = (now: number) => {
    if (last === null) return;
    pendingMs += accumulate(last, now);
    last = now;
  };
  const flushFrom = (minSeconds: number) => {
    const seconds = Math.floor(pendingMs / 1000);
    if (seconds < minSeconds) return;
    pendingMs -= seconds * 1000;
    flush(seconds);
  };

  return {
    resume(now) {
      last ??= now;
    },
    tick(now) {
      count(now);
      flushFrom(FLUSH_SECONDS);
    },
    pause(now) {
      count(now);
      last = null;
      flushFrom(1);
    },
  };
}
