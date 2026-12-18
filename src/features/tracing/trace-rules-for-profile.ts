/**
 * Evaluator rules from `content/tracing.json` for a profile's difficulty
 * ("easy" = wider path tolerance, set per child in the parent area), the item type and
 * the writing lines the glyph sits on (lower case letters are smaller: tighter tolerance).
 */
import { getTracing } from '@/content/content-loader';
import type { GuideSetKey, LearningItem } from '@/content/content-types';
import type { ProfileProgress } from '@/features/progress/progress-types';

import type { TraceRules } from './trace-types';

/**
 * A shape outline is one closed stroke up to 304 units long: at the content's 85% it would
 * close by itself with 18–45 units still open (a square: over half of its last side).
 * To be settled on the iPad.
 */
export const SHAPE_COMPLETE_AT = 0.95;

type TracingRules = ReturnType<typeof getTracing>['rules'];

/**
 * The content gives no "easy" tolerance for lower case: widen `toleranceLower` by the
 * same ratio as upper case (12 → 16), i.e. 8 → 11.
 */
function toleranceFor(easy: boolean, guides: GuideSetKey | null | undefined, r: TracingRules): number {
  if (guides !== 'guidesLower') return easy ? r.toleranceEasy : r.tolerance;
  return easy ? Math.round((r.toleranceLower * r.toleranceEasy) / r.tolerance) : r.toleranceLower;
}

export function traceRulesFor(
  difficulty: ProfileProgress['traceDifficulty'],
  itemType?: LearningItem['type'],
  guides?: GuideSetKey | null,
): TraceRules {
  const content = getTracing().rules;
  const { startRadius, dotRadius, completeAt, maxSkip, failAfterOffPathMs } = content;
  const rules = {
    tolerance: toleranceFor(difficulty === 'easy', guides, content),
    startRadius,
    dotRadius,
    completeAt,
    maxSkip,
    failAfterOffPathMs,
  };
  // Letters and numbers keep the content's rules unchanged.
  return itemType === 'shape' ? { ...rules, completeAt: SHAPE_COMPLETE_AT, resumeOnLift: true } : rules;
}
