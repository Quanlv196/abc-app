/**
 * Evaluator rules from `content/tracing.json` for a profile's difficulty
 * ("easy" = wider path tolerance; the setting UI arrives in P5).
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
