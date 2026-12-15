/** Simple strokes and finger moves shared by the trace evaluator tests. */
import type { Point, TraceStroke } from '@/content/content-types';

import type { TraceEvaluator } from './trace-evaluator';
import type { TraceEvent } from './trace-types';

export const RULES = { tolerance: 12, startRadius: 10, dotRadius: 10, completeAt: 0.85, maxSkip: 0.15, failAfterOffPathMs: 400 };

/** Straight stroke with 32 evenly spaced points, like the content package. */
export function line(order: number, from: Point, to: Point): TraceStroke {
  const points = Array.from({ length: 32 }, (_, i): Point => [
    from[0] + ((to[0] - from[0]) * i) / 31,
    from[1] + ((to[1] - from[1]) * i) / 31,
  ]);
  return { order, kind: 'line', d: '', start: from, end: to, length: Math.hypot(to[0] - from[0], to[1] - from[1]), points };
}

export const DOT: TraceStroke = { order: 2, kind: 'dot', d: '', start: [50, 10], center: [50, 10], length: 0 };
export const DOWN = line(1, [20, 10], [20, 90]); // vertical, 80 long
export const types = (events: TraceEvent[]) => events.map((e) => e.type);

/** Move along y in steps of 4 from `from` to `to` at x. */
export function drag(ev: TraceEvaluator, from: number, to: number, x = 20, t0 = 0): TraceEvent[] {
  const out: TraceEvent[] = [];
  const step = from <= to ? 4 : -4;
  for (let y = from, t = t0; step > 0 ? y <= to : y >= to; y += step, t += 16) out.push(...ev.move([x, y], t));
  return out;
}
