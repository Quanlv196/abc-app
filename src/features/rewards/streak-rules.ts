/**
 * Learning streak: days in a row with at least one finished lesson or game.
 * Dates are LOCAL date keys ("YYYY-MM-DD", see local-date-key.ts).
 */
import { previousDateKey } from '@/features/progress/local-date-key';

/** Active yesterday → +1, already active today → unchanged, anything else → back to 1. */
export function nextStreak(streakDays: number, lastActiveDate: string | null, todayKey: string): number {
  if (lastActiveDate === todayKey) return Math.max(1, streakDays);
  return lastActiveDate === previousDateKey(todayKey) ? streakDays + 1 : 1;
}
