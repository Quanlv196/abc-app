/**
 * Stars from a "max mistakes" rule table. Shared by tracing (`tracing.json`, `failsMax`)
 * and games (`rewards.json`, `mistakesMax`). `null` = any count. Never returns 0 stars.
 */
import type { LessonStars } from '@/features/progress/progress-types';

export interface StarRuleEntry {
  stars: number;
  failsMax?: number | null;
  mistakesMax?: number | null;
}

export function starsFromRule(mistakes: number, rule: readonly StarRuleEntry[]): LessonStars {
  const entry = rule.find((r) => {
    const max = r.failsMax ?? r.mistakesMax ?? null;
    return max === null || mistakes <= max;
  });
  const stars = entry?.stars ?? 1;
  if (stars >= 3) return 3;
  return stars >= 2 ? 2 : 1;
}
