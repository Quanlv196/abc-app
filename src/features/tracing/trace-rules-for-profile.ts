/**
 * Evaluator rules from `content/tracing.json` for a profile's difficulty
 * ("easy" = wider path tolerance, set per child in the parent area) and the item type.
 */
import { getTracing } from '@/content/content-loader';
import type { LearningItem } from '@/content/content-types';
import type { ProfileProgress } from '@/features/progress/progress-types';

import type { TraceRules } from './trace-types';

/**
 * A shape outline is one closed stroke up to 304 units long: at the content's 85% it would
 * close by itself with 18–45 units still open (a square: over half of its last side).
 * To be settled on the iPad.
 */
export const SHAPE_COMPLETE_AT = 0.95;

export function traceRulesFor(difficulty: ProfileProgress['traceDifficulty'], itemType?: LearningItem['type']): TraceRules {
  const { tolerance, toleranceEasy, startRadius, dotRadius, completeAt, maxSkip, failAfterOffPathMs } = getTracing().rules;
  const rules = {
    tolerance: difficulty === 'easy' ? toleranceEasy : tolerance,
    startRadius,
    dotRadius,
    completeAt,
    maxSkip,
    failAfterOffPathMs,
  };
  // Letters and numbers keep the content's rules unchanged.
  return itemType === 'shape' ? { ...rules, completeAt: SHAPE_COMPLETE_AT, resumeOnLift: true } : rules;
}
