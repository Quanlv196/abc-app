/**
 * Evaluator rules from `content/tracing.json` for a profile's difficulty
 * ("easy" = wider path tolerance, set per child in the parent area).
 */
import { getTracing } from '@/content/content-loader';
import type { ProfileProgress } from '@/features/progress/progress-types';

import type { TraceRules } from './trace-types';

export function traceRulesFor(difficulty: ProfileProgress['traceDifficulty']): TraceRules {
  const { tolerance, toleranceEasy, startRadius, dotRadius, completeAt, maxSkip, failAfterOffPathMs } = getTracing().rules;
  return {
    tolerance: difficulty === 'easy' ? toleranceEasy : tolerance,
    startRadius,
    dotRadius,
    completeAt,
    maxSkip,
    failAfterOffPathMs,
  };
}
