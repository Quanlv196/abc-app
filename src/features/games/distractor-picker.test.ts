import { getLearningItem, getLetters } from '@/content/content-loader';
import type { LearningItem } from '@/content/content-types';
import { createSeededRandom } from '@/features/tracing/seeded-random';

import { DISTRACTOR_STRATEGY, pickDistractors, type DistractorStrategy } from './distractor-picker';

const letters = getLetters();

function pick(answerId: string, learned: string[], seed: number, strategy?: DistractorStrategy, count = 2): string[] {
  const answer = getLearningItem(answerId)!;
  const rng = createSeededRandom(seed);
  return pickDistractors({ answer, learnedIds: new Set(learned), allOfType: letters, count, rng, strategy }).map((i) => i.id);
}

describe('pickDistractors', () => {
  it('the app uses the random strategy', () => {
    expect(DISTRACTOR_STRATEGY).toBe('random');
  });

  it('never contains the answer or a duplicate, whatever is learned', () => {
    const learnedSets = [[], ['letter-a'], ['letter-a', 'letter-b'], letters.map((l) => l.id)];
    for (const learned of learnedSets) {
      for (const strategy of ['random', 'confusableWith'] as const) {
        for (const { id } of letters) {
          const ids = pick(id, learned, 7, strategy);
          expect(ids).toHaveLength(2);
          expect(new Set([id, ...ids]).size).toBe(3);
        }
      }
    }
  });

  it('prefers learned items, then tops up with unlearned ones in teaching order', () => {
    expect(pick('letter-m', ['letter-m', 'letter-x'], 1)).toEqual(['letter-x', 'letter-a']);
    expect(pick('letter-a', ['letter-a'], 1)).toEqual(['letter-aw', 'letter-aa']);
  });

  it('same seed → same picks; other seeds reach other items', () => {
    const all = letters.map((l) => l.id);
    expect(pick('letter-a', all, 42)).toEqual(pick('letter-a', all, 42));
    const seen = new Set(Array.from({ length: 50 }, (_, seed) => pick('letter-a', all, seed)).flat());
    expect(seen.size).toBeGreaterThan(10);
  });

  it('random ignores look-alikes: they are not favoured over other learned items', () => {
    expect(pick('letter-b', ['letter-b', 'letter-x', 'letter-y'], 3).sort()).toEqual(['letter-x', 'letter-y']);
  });

  it('confusableWith puts look-alikes first in their own order, then fills like random', () => {
    const learned = ['letter-b', 'letter-x', 'letter-y'];
    expect(pick('letter-b', learned, 3, 'confusableWith')).toEqual(['letter-d', 'letter-p']);
    const [first, second] = pick('letter-c', learned, 3, 'confusableWith');
    expect(first).toBe('letter-e');
    expect(learned).toContain(second);
  });

  it('confusableWith drops ids that do not exist', () => {
    const answer: LearningItem = { ...getLetters()[0]!, confusableWith: ['letter-gone', 'letter-a', 'letter-z', 'letter-k'] };
    const ids = pickDistractors({
      answer, learnedIds: new Set(['letter-x']), allOfType: letters, count: 2, rng: createSeededRandom(1), strategy: 'confusableWith',
    }).map((i) => i.id);
    expect(ids).toEqual(['letter-k', 'letter-x']);
  });
});
