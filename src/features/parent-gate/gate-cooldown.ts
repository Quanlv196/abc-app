/**
 * Wrong answers at the parent gate: after every 3rd one the keypad pauses, 30 s the first
 * time and 2 min after that. Persisted in `root.parentGate`, so a reload does not skip it.
 */
import type { ProgressRoot } from '@/features/progress/progress-types';

type ParentGate = ProgressRoot['parentGate'];

const FAILS_PER_COOLDOWN = 3;
const FIRST_COOLDOWN_MS = 30_000;
const NEXT_COOLDOWN_MS = 120_000;

export const OPEN_GATE: ParentGate = { fails: 0, cooldownUntil: null };

export function registerFail(gate: ParentGate, now: number): ParentGate {
  const fails = gate.fails + 1;
  if (fails % FAILS_PER_COOLDOWN !== 0) return { fails, cooldownUntil: null };
  return { fails, cooldownUntil: now + (fails === FAILS_PER_COOLDOWN ? FIRST_COOLDOWN_MS : NEXT_COOLDOWN_MS) };
}

/** Seconds left, 0 = open. */
export function cooldownSecondsLeft(gate: ParentGate, now: number): number {
  const left = (gate.cooldownUntil ?? 0) - now;
  // Longer than any cooldown: the clock was set back. Never lock the parent out for hours.
  if (left <= 0 || left > NEXT_COOLDOWN_MS) return 0;
  return Math.ceil(left / 1000);
}
