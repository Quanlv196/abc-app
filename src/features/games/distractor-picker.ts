/**
 * Wrong answers for a question. The strategy is a code constant on purpose: the
 * `distractors` field in `games.json` is ignored (user decision 2026-12-14: random).
 */
import type { LearningItem } from '@/content/content-types';

import type { Rng } from './game-types';
import { buildLearnedPool } from './learned-pool';
import { shuffle } from './shuffle';

export type DistractorStrategy = 'random' | 'confusableWith';

export const DISTRACTOR_STRATEGY: DistractorStrategy = 'random';

/**
 * Wrong answers are drawn from at least this many items. With only the learned ones, a
 * beginner would see the same three look-alikes (a, ă, â) in every question.
 */
const MIN_CANDIDATES = 8;

export interface DistractorRequest {
  answer: LearningItem;
  learnedIds: ReadonlySet<string>;
  /** Every allowed answer of this type, sorted by `order`. */
  allOfType: readonly LearningItem[];
  count: number;
  rng: Rng;
  strategy?: DistractorStrategy;
}

/**
 * Random among the learned items, widened to `MIN_CANDIDATES` with the next unlearned ones.
 * `confusableWith` puts the content's look-alikes first. Never the answer or a duplicate.
 */
export function pickDistractors(request: DistractorRequest): LearningItem[] {
  const { answer, learnedIds, allOfType, count, rng, strategy = DISTRACTOR_STRATEGY } = request;
  const candidates = allOfType.filter((i) => i.id !== answer.id);
  const others = shuffle(buildLearnedPool(candidates, learnedIds, MIN_CANDIDATES), rng);
  const lookAlikes =
    strategy === 'confusableWith'
      ? answer.confusableWith.flatMap((id) => candidates.find((i) => i.id === id) ?? [])
      : [];
  return [...new Set([...lookAlikes, ...others])].slice(0, count);
}
