/**
 * Tracing evaluator: TypeScript port of the content package's `code/trace-engine.js`
 * (pure, framework-free, O(32) per move). Differences from the original:
 *  - `cancel()`: drops the current stroke without counting a fail.
 *  - Auto-continue: when a stroke completes with the finger already on the next start
 *    dot, the next stroke starts by itself. Such a stroke can complete but never FAIL:
 *    strokes complete at 85%, so the child is usually still finishing the previous one,
 *    and its end may lead away ("R") or rest right beside a short hook ("ơ", "Ư").
 *  - Moves are walked in small steps from the previous finger position. `maxSkip` is a
 *    limit per step, so without this a quick stroke (few touch events) was rejected.
 */
import type { Point, TraceStroke } from '@/content/content-types';

import type { TraceEvent, TraceInput, TraceRules } from './trace-types';

/** Progress below this is "barely started": lifting the finger there is not a fail. */
const STARTED_PROGRESS = 0.1;
/**
 * A finger still this close (box units) to where it landed has not started drawing. Needed
 * besides STARTED_PROGRESS: landing on the far side of the start dot and trembling is
 * already > 10% of a short stroke.
 */
const BARELY_MOVED = 5;
/** Step length (box units) when walking from one finger position to the next. */
const WALK_STEP = 2;

export interface TraceEvaluatorState {
  stroke: number; // index of the current stroke = number of completed strokes
  progress: number;
  fails: number;
  finished: boolean;
  active: boolean;
}

export interface TraceEvaluator extends TraceInput {
  readonly state: TraceEvaluatorState;
}

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function createTraceEvaluator(strokes: readonly TraceStroke[], rules: TraceRules): TraceEvaluator {
  let index = 0;
  let progress = 0;
  let fails = 0;
  let active = false;
  let autoStarted = false;
  let offSince: number | null = null;
  let finger: Point = [0, 0]; // last known position, valid while a stroke is active
  let landedAt: Point = [0, 0];
  let travelled = false; // moved away from `landedAt` since touching down

  function resetStroke(): void {
    progress = 0;
    active = false;
    autoStarted = false;
    travelled = false;
    offSince = null;
  }

  function begin(stroke: TraceStroke, auto: boolean): TraceEvent {
    resetStroke();
    active = true;
    autoStarted = auto;
    return { type: 'strokeStart', order: stroke.order };
  }

  function fail(stroke: TraceStroke): TraceEvent[] {
    resetStroke();
    fails++;
    return [{ type: 'strokeFailed', order: stroke.order, fails }];
  }

  function finishStroke(stroke: TraceStroke, p: Point): TraceEvent[] {
    resetStroke();
    index++;
    const events: TraceEvent[] = [{ type: 'strokeDone', order: stroke.order }];
    const next = strokes[index];
    if (!next) events.push({ type: 'glyphDone', fails });
    else if (next.kind !== 'dot' && distance(p, next.start) <= rules.startRadius) events.push(begin(next, true));
    return events;
  }

  function offPath(stroke: TraceStroke, t: number): TraceEvent[] {
    offSince ??= t;
    const tooLong = t - offSince >= rules.failAfterOffPathMs;
    if (autoStarted) {
      if (!tooLong) return [];
      resetStroke();
      return [{ type: 'strokeReset', order: stroke.order }];
    }
    return tooLong ? fail(stroke) : [{ type: 'offPath', order: stroke.order }];
  }

  /**
   * Evaluate one finger position (the original engine's `move`). `t` is null for the
   * positions walked through between two touch events: they can advance the stroke, but
   * only real events run the off-path clock (coming back to the path must be forgiven).
   */
  function step(p: Point, t: number | null): TraceEvent[] {
    const stroke = strokes[index];
    const points = stroke?.points;
    if (!active || !stroke || !points) return [];
    // Nearest point ahead of the current progress, at most `maxSkip` further.
    const last = points.length - 1;
    const from = Math.floor(progress * last);
    const to = Math.min(last, Math.ceil((progress + rules.maxSkip) * last));
    let best = from;
    let bestDistance = Infinity;
    for (let k = from; k <= to; k++) {
      const d = distance(p, points[k]!);
      if (d < bestDistance) {
        bestDistance = d;
        best = k;
      }
    }
    if (bestDistance > rules.tolerance) return t === null ? [] : offPath(stroke, t);
    offSince = null;
    progress = Math.max(progress, best / last);
    if (progress >= rules.completeAt) return finishStroke(stroke, p);
    return [{ type: 'progress', order: stroke.order, progress }];
  }

  return {
    get state() {
      return { stroke: index, progress, fails, finished: index >= strokes.length, active };
    },

    isTracing: () => active,

    canTakeOver(p) {
      const stroke = strokes[index];
      if (!active || !stroke) return true;
      // An auto-started stroke belongs to a finger that just traced: never a palm.
      return !autoStarted && !travelled && distance(p, stroke.start) <= rules.startRadius;
    },

    down(p) {
      const stroke = strokes[index];
      if (!stroke) return [];
      if (stroke.kind === 'dot') {
        const hit = distance(p, stroke.center ?? stroke.start) <= rules.dotRadius;
        return hit ? finishStroke(stroke, p) : [{ type: 'hintStart', order: stroke.order }];
      }
      if (distance(p, stroke.start) > rules.startRadius) return [{ type: 'hintStart', order: stroke.order }];
      finger = p;
      landedAt = p;
      return [begin(stroke, false)];
    },

    move(p, t) {
      if (!active) return [];
      const start = finger;
      finger = p;
      if (distance(p, landedAt) > BARELY_MOVED) travelled = true;
      const steps = Math.max(1, Math.ceil(distance(start, p) / WALK_STEP));
      const changes: TraceEvent[] = [];
      let latest: TraceEvent[] = [];
      for (let i = 1; i <= steps && active; i++) {
        const f = i / steps;
        latest = step([start[0] + (p[0] - start[0]) * f, start[1] + (p[1] - start[1]) * f], i < steps ? null : t);
        // Of the per-step `progress`/`offPath` only the final one matters to callers.
        if (latest.some((e) => e.type !== 'progress' && e.type !== 'offPath')) {
          changes.push(...latest);
          latest = [];
        }
      }
      return [...changes, ...latest];
    },

    up() {
      const stroke = strokes[index];
      if (active && stroke && !autoStarted && travelled && progress > STARTED_PROGRESS) return fail(stroke);
      resetStroke();
      return [];
    },

    cancel: resetStroke,
  };
}
