/**
 * Wrong answers for a question. The strategy is a code constant on purpose: the
 * `distractors` field in `games.json` is ignored (user decision 2026-12-14: random).
 */
import type { LearningItem } from '@/content/content-types';

import type { Rng } from './game-types';
import { shuffle } from './shuffle';

export type DistractorStrategy = 'random' | 'confusableWith';

export const DISTRACTOR_STRATEGY: DistractorStrategy = 'random';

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
 * Learned items first (shuffled), then unlearned ones in teaching order. `confusableWith`
 * puts the content's look-alikes before both. Never the answer, never a duplicate.
 */
export function pickDistractors(request: DistractorRequest): LearningItem[] {
  const { answer, learnedIds, allOfType, count, rng, strategy = DISTRACTOR_STRATEGY } = request;
  const candidates = allOfType.filter((i) => i.id !== answer.id);
  const learned = shuffle(candidates.filter((i) => learnedIds.has(i.id)), rng);
  const unlearned = candidates.filter((i) => !learnedIds.has(i.id));
  const lookAlikes =
    strategy === 'confusableWith'
      ? answer.confusableWith.flatMap((id) => candidates.find((i) => i.id === id) ?? [])
      : [];
  return [...new Set([...lookAlikes, ...learned, ...unlearned])].slice(0, count);
}
