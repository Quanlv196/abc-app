/**
 * Every bundled shape outline with the shape rules (`traceRulesFor(…, 'shape')`): a shaky
 * finger finishes with 0 fails, also when lifting the finger 3 times on the way; backwards
 * is never accepted. Also checks what the canvas relies on to draw the part already traced
 * (`<Path end={progress}>`): the point at `progress` of the length of `d` is `resumePoint`.
 * No "quick flick" case: 5 touch events per outline would cut the corners of a polygon.
 */
import { getShapes } from '@/content/content-loader';
import type { Point, TraceStroke } from '@/content/content-types';

import { createSeededRandom } from './seeded-random';
import { createTraceEvaluator, type TraceEvaluator } from './trace-evaluator';
import { traceRulesFor } from './trace-rules-for-profile';

const shapes = getShapes().map((s): [string, TraceStroke[]] => [s.id, s.trace.strokes]);
const FRAME_MS = 16;

interface FingerOptions {
  jitter?: number; // ± units
  reverse?: boolean;
  lifts?: number; // times the finger leaves the board in the middle of each stroke
  difficulty?: 'normal' | 'easy';
}

type Finger = { evaluator: TraceEvaluator; shaky: (p: Point) => Point; t: number };

/** One finger-down → moves → lift, from where the evaluator says to go on up to `end`. */
function tracePart(finger: Finger, all: readonly Point[], end: number, first: boolean): void {
  const { evaluator } = finger;
  // Pick up again where the evaluator says, as a child follows the moved start dot.
  const from = first ? all[0]! : (evaluator.resumePoint() ?? all[0]!);
  const resumeAt = first ? 0 : Math.round(evaluator.state.progress * (all.length - 1));
  evaluator.down(from, finger.t);
  for (const p of all.slice(resumeAt, end + 1)) evaluator.move(finger.shaky(p), (finger.t += FRAME_MS));
  evaluator.up();
  finger.t += 300;
}

function trace(strokes: TraceStroke[], { jitter = 0, reverse = false, lifts = 0, difficulty = 'normal' }: FingerOptions) {
  const random = createSeededRandom(20261216);
  const shaky = (p: Point): Point => [p[0] + (random() * 2 - 1) * jitter, p[1] + (random() * 2 - 1) * jitter];
  const finger: Finger = { evaluator: createTraceEvaluator(strokes, traceRulesFor(difficulty, 'shape')), shaky, t: 0 };
  strokes.forEach((s, i) => {
    const all = reverse ? [...s.points!].reverse() : s.points!;
    const last = all.length - 1;
    for (let part = 0; part <= lifts && finger.evaluator.state.stroke === i; part++) {
      tracePart(finger, all, Math.round(((part + 1) * last) / (lifts + 1)), part === 0);
    }
  });
  return finger.evaluator.state;
}

/** Points along an absolute "M x y L x y C x1 y1 x2 y2 x y" path (what the shapes use). */
function flattenPath(d: string): Point[] {
  const tokens = d.match(/[MLC]|-?\d+(?:\.\d+)?/g) ?? [];
  const out: Point[] = [];
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const command = tokens[i++];
    if (command === 'M' || command === 'L') out.push([num(), num()]);
    else if (command === 'C') {
      const p0 = out.at(-1)!;
      const [p1, p2, p3]: [Point, Point, Point] = [[num(), num()], [num(), num()], [num(), num()]];
      for (let k = 1; k <= 64; k++) {
        const u = k / 64;
        const a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u ** 2, e = u ** 3;
        out.push([a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]]);
      }
    } else throw new Error(`unexpected path command ${command}`);
  }
  return out;
}

/** The point at `fraction` of the polyline's length. */
function pointAtLength(polyline: Point[], fraction: number): Point {
  const lengths = polyline.slice(1).map((p, k) => Math.hypot(p[0] - polyline[k]![0], p[1] - polyline[k]![1]));
  let left = fraction * lengths.reduce((a, b) => a + b, 0);
  for (const [k, length] of lengths.entries()) {
    if (left <= length) {
      const [a, b] = [polyline[k]!, polyline[k + 1]!];
      return [a[0] + ((b[0] - a[0]) * left) / length, a[1] + ((b[1] - a[1]) * left) / length];
    }
    left -= length;
  }
  return polyline.at(-1)!;
}

describe('every shape in the content package', () => {
  it('covers 12 shapes', () => {
    expect(shapes).toHaveLength(12);
  });

  it.each(shapes)('%s: shaky finger (±4) finishes with 0 fails', (_id, strokes) => {
    expect(trace(strokes, { jitter: 4 })).toMatchObject({ finished: true, fails: 0 });
  });

  it.each(shapes)('%s: shaky finger on easy finishes with 0 fails', (_id, strokes) => {
    expect(trace(strokes, { jitter: 4, difficulty: 'easy' })).toMatchObject({ finished: true, fails: 0 });
  });

  it.each(shapes)('%s: lifting the finger 3 times on the way still finishes with 0 fails', (_id, strokes) => {
    expect(trace(strokes, { jitter: 4, lifts: 3 })).toMatchObject({ finished: true, fails: 0 });
  });

  it.each(shapes)('%s: traced backwards is not accepted', (_id, strokes) => {
    expect(trace(strokes, { reverse: true }).finished).toBe(false);
  });

  it.each(shapes)('%s: the point at `progress` along `d` is the resume point (< 2 units)', (_id, strokes) => {
    for (const s of strokes) {
      const polyline = flattenPath(s.d);
      const last = s.points!.length - 1;
      s.points!.forEach((p, k) => {
        const [x, y] = pointAtLength(polyline, k / last);
        expect(Math.hypot(x - p[0], y - p[1])).toBeLessThan(2);
      });
    }
  });

  it('does not close by itself before the last 5% of the outline', () => {
    const square = getShapes().find((s) => s.id === 'shape-vuong')!.trace.strokes;
    const points = square[0]!.points!;
    const evaluator = createTraceEvaluator(square, traceRulesFor('normal', 'shape'));
    evaluator.down(points[0]!, 0);
    const stopAt = Math.floor(points.length * 0.9);
    points.slice(0, stopAt).forEach((p, k) => evaluator.move(p, k * FRAME_MS));
    expect(evaluator.state.finished).toBe(false);
  });
});
