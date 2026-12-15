/**
 * Numbers behind the parent report (screen 11), pure.
 */
import { localDateKey } from '@/features/progress/local-date-key';

export interface DayUsage {
  label: string;
  minutes: number;
}

const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/** Monday to Sunday of the week that contains `todayKey`. */
export function weekUsage(dailySeconds: Record<string, number>, todayKey: string): DayUsage[] {
  const [y, m, d] = todayKey.split('-').map(Number);
  const daysSinceMonday = (new Date(y!, m! - 1, d!).getDay() + 6) % 7;
  return DAY_LABELS.map((label, i) => {
    const key = localDateKey(new Date(y!, m! - 1, d! - daysSinceMonday + i));
    return { label, minutes: (dailySeconds[key] ?? 0) / 60 };
  });
}

/** Average over the days the app was used (Figma: 68 min on 6 days → 11), whole minutes. */
export function averageMinutes(days: readonly DayUsage[]): number {
  const used = days.filter((day) => day.minutes > 0);
  if (used.length === 0) return 0;
  return Math.round(used.reduce((sum, day) => sum + day.minutes, 0) / used.length);
}

/** One slip is not a habit. */
const MIN_COUNT = 2;
const MAX_PAIRS = 3;

/**
 * The pairs mixed up most, as [id, id]. "b taken for d" and "d taken for b" are one pair, in
 * the direction that happened more often.
 */
export function topConfusedPairs(confusions: Record<string, number>): [string, string][] {
  const pairs = new Map<string, { pair: [string, string]; most: number; total: number }>();
  for (const [key, count] of Object.entries(confusions)) {
    const [target, picked] = key.split('|');
    if (!target || !picked) continue;
    const id = [target, picked].sort().join('|');
    const known = pairs.get(id);
    const isMain = !known || count > known.most;
    pairs.set(id, {
      pair: isMain ? [target, picked] : known.pair,
      most: isMain ? count : known.most,
      total: (known?.total ?? 0) + count,
    });
  }
  return [...pairs.values()]
    .filter((p) => p.total >= MIN_COUNT)
    .sort((a, b) => b.total - a.total)
    .slice(0, MAX_PAIRS)
    .map((p) => p.pair);
}
