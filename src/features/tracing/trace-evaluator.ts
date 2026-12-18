/**
 * Tracing evaluator: TypeScript port of the content package's `code/trace-engine.js`
 * (pure, framework-free, O(32) per move). Differences from the original:
 *  - `cancel()`: drops the current stroke without counting a fail.
 *  - Auto-continue: when a stroke completes with the finger already on the next start
 *    dot, the next stroke starts by itself. Such a stroke can complete but never FAIL:
 *    strokes complete at 85%, so the child is usually still finishing the previous one,
 *    and its end may lead away ("R") or rest right beside the next start ("a", "g", "q").
 *  - Moves are walked in small steps from the previous finger position. `maxSkip` is a
 *    limit per step, so without this a quick stroke (few touch events) was rejected.
 *  - `resumeOnLift` (shapes, whose outline is one long stroke): lifting, failing or an
 *    interruption pause the stroke instead of wiping it; it goes on from `resumePoint()`.
 */
import type { Point, TraceStroke } from '@/content/content-types';

import { distance, nearestPointAhead } from './trace-stroke-geometry';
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
  /** Where the current stroke (re)starts: its start, or where a paused one stopped. */
  resumePoint(): Point | undefined;
}

export function createTraceEvaluator(strokes: readonly TraceStroke[], rules: TraceRules): TraceEvaluator {
  let index = 0;
  let progress = 0;
  let fails = 0;
  let active = false;
  let autoStarted = false;
  let offSince: number | null = null;
  let finger: Point = [0, 0]; // last known position, valid while a stroke is active
  let landedAt: Point = [0, 0];
  let anchor: Point = [0, 0]; // resume point when the stroke was picked up
  let pickedUpAt = 0; // progress when the stroke was picked up
  let travelled = false; // moved away from `landedAt` since touching down

  /** Not tracing any more, progress kept. */
  function pause(): void {
    active = false;
    autoStarted = false;
    travelled = false;
    offSince = null;
  }

  function resetStroke(): void {
    progress = 0;
    pause();
  }

  /** End the current attempt: wipe it, or keep it to go on later (`resumeOnLift`). */
  function stop(): void {
    if (rules.resumeOnLift) pause();
    else resetStroke();
  }

  function resumePoint(): Point | undefined {
    const stroke = strokes[index];
    const points = stroke?.points;
    if (!stroke || !points || progress === 0) return stroke?.start;
    // progress is always index/last: round only absorbs the float error.
    return points[Math.round(progress * (points.length - 1))] ?? stroke.start;
  }

  function begin(stroke: TraceStroke, auto: boolean): TraceEvent {
    if (rules.resumeOnLift && !auto) pause();
    else resetStroke();
    active = true;
    autoStarted = auto;
    pickedUpAt = progress;
    return { type: 'strokeStart', order: stroke.order };
  }

  function fail(stroke: TraceStroke): TraceEvent[] {
    stop();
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
      stop();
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
    const nearest = nearestPointAhead(points, progress, rules.maxSkip, p);
    if (nearest.distance > rules.tolerance) return t === null ? [] : offPath(stroke, t);
    offSince = null;
    progress = Math.max(progress, nearest.progress);
    if (progress >= rules.completeAt) return finishStroke(stroke, p);
    return [{ type: 'progress', order: stroke.order, progress }];
  }

  return {
    get state() {
      return { stroke: index, progress, fails, finished: index >= strokes.length, active };
    },

    isTracing: () => active,
    resumePoint,

    canTakeOver(p) {
      const stroke = strokes[index];
      if (!active || !stroke) return true;
      // An auto-started stroke belongs to a finger that just traced: never a palm.
      return !autoStarted && !travelled && distance(p, anchor) <= rules.startRadius;
    },

    down(p) {
      const stroke = strokes[index];
      if (!stroke) return [];
      if (stroke.kind === 'dot') {
        const hit = distance(p, stroke.center ?? stroke.start) <= rules.dotRadius;
        return hit ? finishStroke(stroke, p) : [{ type: 'hintStart', order: stroke.order }];
      }
      // A takeover (palm → finger) is checked against where the stroke was picked up.
      const from = active ? anchor : (resumePoint() ?? stroke.start);
      if (distance(p, from) > rules.startRadius) return [{ type: 'hintStart', order: stroke.order }];
      finger = p;
      landedAt = p;
      anchor = from;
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
      const midway = active && !autoStarted && travelled && progress > STARTED_PROGRESS;
      if (stroke && midway && !rules.resumeOnLift) return fail(stroke);
      if (active && !travelled) progress = pickedUpAt; // a touch that never drew leaves nothing
      stop();
      return [];
    },

    cancel: stop,
  };
}
