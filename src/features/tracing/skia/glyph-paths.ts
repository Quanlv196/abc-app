/**
 * Skia paths for the trace canvas, all in the 100×100 trace box.
 * Skia subtree: only load through `tracing-canvas-host`.
 */
import { Skia, type SkPath } from '@shopify/react-native-skia';

import type { TraceStroke } from '@/content/content-types';

/** A stroke's drawable shape; `dot` strokes (the dot of "i") are a filled circle. */
export type StrokeShape = { kind: 'path'; path: SkPath } | { kind: 'dot'; x: number; y: number };

export function buildStrokeShapes(strokes: readonly TraceStroke[]): StrokeShape[] {
  return strokes.map((s) => {
    const path = s.kind === 'dot' ? null : Skia.Path.MakeFromSVGString(s.d);
    if (path) return { kind: 'path', path };
    const [x, y] = s.center ?? s.start;
    return { kind: 'dot', x, y };
  });
}

const ARROW = { gap: 7, length: 9, head: 3.5 };

/** Small arrow just past the start dot, pointing along the stroke's first direction. */
export function buildStartArrow(stroke: TraceStroke): SkPath | null {
  if (!stroke.startDir) return null;
  const [dx, dy] = stroke.startDir;
  const [sx, sy] = stroke.start;
  const at = (along: number, side: number): [number, number] => [sx + dx * along - dy * side, sy + dy * along + dx * side];
  const tip = at(ARROW.gap + ARROW.length, 0);
  const neck = ARROW.gap + ARROW.length - ARROW.head;
  return Skia.PathBuilder.Make()
    .moveTo(...at(ARROW.gap, 0))
    .lineTo(...tip)
    .moveTo(...at(neck, ARROW.head))
    .lineTo(...tip)
    .lineTo(...at(neck, -ARROW.head))
    .build();
}
