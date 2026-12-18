import { getTracing } from '@/content/content-loader';
import type { Point, TraceStroke } from '@/content/content-types';

import { createTraceEvaluator } from './trace-evaluator';
import { traceRulesFor } from './trace-rules-for-profile';

/** Vertical stroke at x=20, 32 evenly spaced points, like the content package. */
const VERTICAL: TraceStroke = {
  order: 1,
  kind: 'line',
  d: '',
  start: [20, 10],
  end: [20, 90],
  length: 80,
  points: Array.from({ length: 32 }, (_, i): Point => [20, 10 + (80 * i) / 31]),
};

describe('traceRulesFor', () => {
  it('normal uses the content tolerance, easy the wider toleranceEasy, the rest is shared', () => {
    const { tolerance, toleranceEasy, startRadius, dotRadius, completeAt, maxSkip, failAfterOffPathMs } = getTracing().rules;
    const shared = { startRadius, dotRadius, completeAt, maxSkip, failAfterOffPathMs };
    const normal = traceRulesFor('normal');
    const easy = traceRulesFor('easy');
    expect(easy.tolerance).toBeGreaterThan(normal.tolerance);
    expect(normal).toEqual({ ...shared, tolerance });
    expect(easy).toEqual({ ...shared, tolerance: toleranceEasy });
  });

  it('lower case (guidesLower) uses toleranceLower, and on easy widens it like upper case', () => {
    const { tolerance, toleranceEasy, toleranceLower } = getTracing().rules;
    expect(traceRulesFor('normal', 'letter', 'guidesLower').tolerance).toBe(8);
    expect(traceRulesFor('easy', 'letter', 'guidesLower').tolerance).toBe(11); // 8 × 16 / 12, rounded
    expect(toleranceLower).toBe(8);
    expect(traceRulesFor('normal', 'letter', 'guides').tolerance).toBe(tolerance);
    expect(traceRulesFor('easy', 'number', 'guides').tolerance).toBe(toleranceEasy);
  });

  it('a hand 14 units off the line is accepted on easy and rejected on normal', () => {
    const offBy14 = (difficulty: 'easy' | 'normal') => {
      const ev = createTraceEvaluator([VERTICAL], traceRulesFor(difficulty));
      ev.down([20, 10], 0);
      for (let k = 1; k <= 8; k++) ev.move(VERTICAL.points![k]!, k * 16);
      return ev.move([34, VERTICAL.points![8]![1]], 200).map((e) => e.type);
    };
    expect(offBy14('easy')).toEqual(['progress']);
    expect(offBy14('normal')).toEqual(['offPath']);
  });
});
