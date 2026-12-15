/**
 * Which items a `pool: "learned"` game asks about: everything the child has finished, and
 * while that is fewer than `minPool`, the next unlearned items in teaching order.
 */
import type { LearningItem } from '@/content/content-types';

/** `allOfType` must be sorted by `order` (the content loader guarantees it). */
export function buildLearnedPool(
  allOfType: readonly LearningItem[],
  learnedIds: ReadonlySet<string>,
  minPool: number,
): LearningItem[] {
  const learned = allOfType.filter((i) => learnedIds.has(i.id));
  const unlearned = allOfType.filter((i) => !learnedIds.has(i.id));
  return [...learned, ...unlearned.slice(0, Math.max(0, minPool - learned.length))];
}
