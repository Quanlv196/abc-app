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

  /** Every item the picker can reach, over many seeds. */
  const reachable = (answerId: string, learned: string[]) =>
    new Set(Array.from({ length: 300 }, (_, seed) => pick(answerId, learned, seed)).flat());

  it('few learned: draws from 8 items, the learned ones plus the next in teaching order', () => {
    const next = (n: number, not: string[]) => letters.map((l) => l.id).filter((id) => !not.includes(id)).slice(0, n);
    expect(reachable('letter-a', [])).toEqual(new Set(next(8, ['letter-a'])));
    const first3 = ['letter-a', 'letter-aw', 'letter-aa'];
    expect(reachable('letter-a', first3)).toEqual(new Set(next(8, ['letter-a'])));
    expect(reachable('letter-m', ['letter-m', 'letter-x'])).toEqual(new Set(['letter-x', ...next(7, [])]));
  });

  it('8 or more other learned items: only learned ones', () => {
    const learned = letters.slice(10, 20).map((l) => l.id);
    expect(reachable(learned[0]!, learned)).toEqual(new Set(learned.slice(1)));
  });

  it('same seed → same picks; other seeds reach other items', () => {
    const all = letters.map((l) => l.id);
    expect(pick('letter-a', all, 42)).toEqual(pick('letter-a', all, 42));
    const seen = new Set(Array.from({ length: 50 }, (_, seed) => pick('letter-a', all, seed)).flat());
    expect(seen.size).toBeGreaterThan(10);
  });

  it('random does not favour look-alikes', () => {
    const all = letters.map((l) => l.id);
    const draws = Array.from({ length: 300 }, (_, seed) => pick('letter-b', all, seed));
    const withLookAlike = draws.filter((ids) => ids.includes('letter-d') || ids.includes('letter-p'));
    expect(withLookAlike.length).toBeLessThan(100); // about 14% expected
  });

  it('confusableWith puts look-alikes first in their own order, then fills like random', () => {
    const learned = letters.slice(10).map((l) => l.id);
    expect(pick('letter-b', learned, 3, 'confusableWith')).toEqual(['letter-d', 'letter-p']);
    const [first, second] = pick('letter-c', learned, 3, 'confusableWith');
    expect(first).toBe('letter-e');
    expect(learned).toContain(second);
  });

  it('confusableWith drops ids that do not exist', () => {
    const answer: LearningItem = { ...getLetters()[0]!, confusableWith: ['letter-gone', 'letter-a', 'letter-z', 'letter-k'] };
    const ids = pickDistractors({
      answer, learnedIds: new Set(), allOfType: letters, count: 1, rng: createSeededRandom(1), strategy: 'confusableWith',
    }).map((i) => i.id);
    expect(ids).toEqual(['letter-k']);
  });
});
