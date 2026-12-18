/**
 * Pure geometry on a stroke's sampled `points` (trace-box units), used by the evaluator.
 */
import type { Point } from '@/content/content-types';

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Point of `points` nearest to `p`, searched from `progress` up to `maxSkip` further (both
 * 0–1 of the stroke): the finger may only move forward, and never jump far ahead.
 */
export function nearestPointAhead(points: readonly Point[], progress: number, maxSkip: number, p: Point) {
  const last = points.length - 1;
  const from = Math.floor(progress * last);
  const to = Math.min(last, Math.ceil((progress + maxSkip) * last));
  let index = from;
  let bestDistance = Infinity;
  for (let k = from; k <= to; k++) {
    const d = distance(p, points[k]!);
    if (d < bestDistance) {
      bestDistance = d;
      index = k;
    }
  }
  return { index, distance: bestDistance, progress: index / last };
}
