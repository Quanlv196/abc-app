/**
 * Tracing vocabulary shared by the evaluator, the lesson session and the Skia canvas.
 * All points are in the 100×100 trace box (origin top-left, y down).
 */
import type { GuideSetKey, Point } from '@/content/content-types';

export const TRACE_BOX = 100;

/**
 * Lower case (Tập viết lớp 1) glyphs are ~22 units tall against ~57 for upper case: their
 * strokes, start dot, arrow and demo hand are drawn this much smaller, or the 9-unit strokes
 * would fill the loops of b, h, k, l, g, y and the eyes of a, e (the content keeps one style).
 */
export const LOWER_GLYPH_SCALE = 0.6;

/** Drawing scale of a glyph on these writing lines (1 for print lines and shapes). */
export function glyphScaleFor(guides: GuideSetKey | null): number {
  return guides === 'guidesLower' ? LOWER_GLYPH_SCALE : 1;
}

/** Drawn around the box: strokes are 9 units thick, so tails (g, p, q, y) reach past y=100. */
const BOARD_MARGIN = 4;

/** Box ↔ board pixels for a square board of `size` px (box + margin on every side). */
export function boardGeometry(size: number) {
  const scale = size / (TRACE_BOX + BOARD_MARGIN * 2);
  return { scale, offset: BOARD_MARGIN * scale };
}

export interface TraceRules {
  tolerance: number;
  startRadius: number;
  dotRadius: number;
  completeAt: number; // 0–1 of the stroke
  maxSkip: number; // 0–1 of the stroke, per move
  failAfterOffPathMs: number;
  /**
   * Shapes: lifting the finger, a fail or an interruption keep what was traced, and the
   * stroke goes on from where it stopped. Off (letters, numbers) when missing.
   */
  resumeOnLift?: boolean;
}

export type TraceEvent =
  | { type: 'hintStart'; order: number } // touched away from the start dot
  | { type: 'strokeStart'; order: number }
  | { type: 'progress'; order: number; progress: number }
  | { type: 'offPath'; order: number }
  | { type: 'strokeFailed'; order: number; fails: number }
  /** An auto-continued stroke was dropped (never a fail, see trace-evaluator.ts). */
  | { type: 'strokeReset'; order: number }
  | { type: 'strokeDone'; order: number }
  | { type: 'glyphDone'; fails: number };

/** Finger input sink. Times are ms from any monotonic-enough clock. */
export interface TraceInput {
  down(p: Point, t: number): TraceEvent[];
  move(p: Point, t: number): TraceEvent[];
  up(): TraceEvent[];
  /** System interruption (call, notification…): drop the current stroke, never a fail. */
  cancel(): void;
  /** True while a stroke is being traced, i.e. while ink should follow the finger. */
  isTracing(): boolean;
  /**
   * May a new finger at `p` replace the tracked one? Yes when nothing is being traced, or
   * when the stroke has barely begun and `p` is on its start dot: a palm resting there
   * looks like a started stroke and would otherwise lock the child's finger out.
   */
  canTakeOver(p: Point): boolean;
}
