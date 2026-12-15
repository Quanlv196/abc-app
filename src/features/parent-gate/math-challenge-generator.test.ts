import { createSeededRandom } from '@/features/tracing/seeded-random';

import { checkAnswer, createMathChallenge, MAX_ANSWER_DIGITS } from './math-challenge-generator';

describe('math challenge', () => {
  it('always adds two 2-digit numbers, none of them round, and the answer fits the input', () => {
    const random = createSeededRandom(7);
    for (let i = 0; i < 1000; i++) {
      const { a, b } = createMathChallenge(random);
      for (const n of [a, b]) {
        expect(n).toBeGreaterThanOrEqual(10);
        expect(n).toBeLessThanOrEqual(99);
        expect(n % 10).not.toBe(0);
      }
      expect(String(a + b).length).toBeLessThanOrEqual(MAX_ANSWER_DIGITS);
    }
  });

  it('is reproducible with a seed and stays in range when random() returns 0 or 1', () => {
    expect(createMathChallenge(createSeededRandom(3))).toEqual(createMathChallenge(createSeededRandom(3)));
    expect(createMathChallenge(() => 0)).toEqual({ a: 12, b: 12 });
    expect(createMathChallenge(() => 1)).toEqual({ a: 89, b: 89 });
  });

  it.each([
    ['71', true],
    ['071', true],
    ['72', false],
    ['', false],
    ['7a', false],
    ['7.1e1', false],
    [' 71', false],
    ['71 ', false],
    ['+71', false],
    ['-71', false],
    ['७१', false], // Devanagari digits are not 0-9
  ])('23 + 48 = "%s" → %s', (answer, expected) => {
    expect(checkAnswer({ a: 23, b: 48 }, answer)).toBe(expected);
  });
});
