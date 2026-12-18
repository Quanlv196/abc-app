/**
 * Port of the content package's `code/test-trace.mjs`: every bundled glyph (29 letters in
 * lower + upper case, 11 numbers) can be traced by a slightly shaky finger with 0 fails,
 * and is never accepted when traced backwards. Jitter is seeded → reproducible.
 */
import { getLetters, getNumbers } from '@/content/content-loader';
import type { GlyphTrace, Point } from '@/content/content-types';

import { createSeededRandom } from './seeded-random';
import { createTraceEvaluator } from './trace-evaluator';
import { traceRulesFor } from './trace-rules-for-profile';

/** Label + the glyph (strokes and writing lines: lower case is scored tighter). */
const glyphs: [string, GlyphTrace][] = [
  ...getLetters().flatMap((l): [string, GlyphTrace][] => [
    [l.char, l.trace.lower],
    [l.upper, l.trace.upper],
  ]),
  ...getNumbers().map((n): [string, GlyphTrace] => [n.digit, n.trace]),
];

const FRAME_MS = 16;

interface FingerOptions {
  jitter?: number; // ± units
  reverse?: boolean;
  lingerMs?: number; // rest on the stroke's end before lifting
  samples?: number; // touch events per stroke (default: every point)
}

function trace({ strokes, guides }: GlyphTrace, { jitter = 0, reverse = false, lingerMs = 0, samples }: FingerOptions) {
  const random = createSeededRandom(20261215);
  const shaky = (p: Point): Point => [p[0] + (random() * 2 - 1) * jitter, p[1] + (random() * 2 - 1) * jitter];
  const evaluator = createTraceEvaluator(strokes, traceRulesFor('normal', 'letter', guides));
  let t = 0;
  for (const s of strokes) {
    if (!s.points) {
      evaluator.down(s.center!, t);
      evaluator.up();
      continue;
    }
    const all = reverse ? [...s.points].reverse() : s.points;
    const points = samples ? Array.from({ length: samples + 1 }, (_, i) => all[Math.round((i * (all.length - 1)) / samples)]!) : all;
    evaluator.down(points[0]!, t);
    for (const p of points) evaluator.move(shaky(p), (t += FRAME_MS));
    for (let rest = 0; rest < lingerMs; rest += FRAME_MS) evaluator.move(shaky(points.at(-1)!), (t += FRAME_MS));
    evaluator.up();
    t += 200;
  }
  return evaluator.state;
}

describe('every glyph in the content package', () => {
  it('covers 69 glyphs', () => {
    expect(glyphs).toHaveLength(69);
  });

  it.each(glyphs)('%s: shaky finger (±4) finishes with 0 fails', (_label, glyph) => {
    expect(trace(glyph, { jitter: 4 })).toMatchObject({ finished: true, fails: 0 });
  });

  it.each(glyphs)('%s: resting a second on each stroke end is never a fail', (_label, glyph) => {
    expect(trace(glyph, { jitter: 4, lingerMs: 1000 })).toMatchObject({ finished: true, fails: 0 });
  });

  it.each(glyphs)('%s: a quick flick (5 touch events per stroke) finishes with 0 fails', (_label, glyph) => {
    expect(trace(glyph, { jitter: 1, samples: 5 })).toMatchObject({ finished: true, fails: 0 });
  });

  it.each(glyphs)('%s: traced backwards is not accepted', (_label, glyph) => {
    expect(trace(glyph, { reverse: true }).finished).toBe(false);
  });
});
