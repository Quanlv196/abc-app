/**
 * One tracing lesson (pure state machine, no React/audio): a letter is lower → upper, a
 * number is the same glyph twice, a shape is traced once. Wraps one evaluator per round,
 * adds up fails over the whole lesson and decides when the hand hint shows.
 */
import type { GuideSetKey, LearningItem, Point, TraceStroke } from '@/content/content-types';

import { createTraceEvaluator, type TraceEvaluator } from './trace-evaluator';
import type { TraceEvent, TraceInput, TraceRules } from './trace-types';

export interface TraceRound {
  label: string;
  strokes: readonly TraceStroke[];
  /** Writing lines the glyph sits on; null = none (shapes). Also picks the tolerance. */
  guides: GuideSetKey | null;
}

/** What the screen renders; a new object per read, only changes on stroke/round events. */
export interface TraceLessonView {
  round: number;
  label: string;
  strokes: readonly TraceStroke[];
  guides: GuideSetKey | null;
  /** Completed strokes = index of the current stroke. */
  strokeIndex: number;
  /** 0–1 of the current stroke already traced (> 0 only when a paused stroke resumes). */
  progress: number;
  /** Where the finger must go on the current stroke; undefined once the glyph is done. */
  resumePoint: Point | undefined;
  showHint: boolean;
  roundDone: boolean;
}

export interface TraceLessonSession extends TraceInput {
  view(): TraceLessonView;
  isLastRound(): boolean;
  /** Fails over all rounds so far (also the lesson's mistake count). */
  totalFails(): number;
  /** Go to the next glyph. No-op unless the current one is done and another exists. */
  nextRound(): void;
  /** Wipe the current glyph and start it again. Fails already made still count. */
  restartRound(): void;
}

export function traceRoundsFor(item: LearningItem): TraceRound[] {
  if (item.type === 'letter') {
    return [
      { label: item.char, strokes: item.trace.lower.strokes, guides: item.trace.lower.guides ?? 'guides' },
      { label: item.upper, strokes: item.trace.upper.strokes, guides: item.trace.upper.guides ?? 'guides' },
    ];
  }
  // The title already says "hình": "Tô hình" + "tròn".
  if (item.type === 'shape') return [{ label: item.name.replace(/^Hình /, ''), strokes: item.trace.strokes, guides: null }];
  const round: TraceRound = { label: item.digit, strokes: item.trace.strokes, guides: item.trace.guides ?? 'guides' };
  return [round, round];
}

export function createTraceLessonSession(
  rounds: readonly TraceRound[],
  /** Per round: lower case letters are scored tighter than upper case (tracing.json). */
  rulesFor: (round: TraceRound) => TraceRules,
  hintAfterFails: number,
): TraceLessonSession {
  let round = 0;
  let previousFails = 0; // from finished rounds and restarts
  let strokeFails = 0; // on the current stroke, for the hint
  let evaluator: TraceEvaluator = createTraceEvaluator(rounds[0]!.strokes, rulesFor(rounds[0]!));

  function newEvaluator(): void {
    previousFails += evaluator.state.fails;
    strokeFails = 0;
    evaluator = createTraceEvaluator(rounds[round]!.strokes, rulesFor(rounds[round]!));
  }

  function track(events: TraceEvent[]): TraceEvent[] {
    for (const e of events) {
      if (e.type === 'strokeFailed') strokeFails++;
      else if (e.type === 'strokeDone') strokeFails = 0;
    }
    return events;
  }

  return {
    down: (p, t) => track(evaluator.down(p, t)),
    move: (p, t) => track(evaluator.move(p, t)),
    up: () => track(evaluator.up()),
    cancel: () => evaluator.cancel(),
    isTracing: () => evaluator.isTracing(),
    canTakeOver: (p) => evaluator.canTakeOver(p),

    view() {
      const { stroke, active, finished, progress } = evaluator.state;
      return {
        round,
        label: rounds[round]!.label,
        strokes: rounds[round]!.strokes,
        guides: rounds[round]!.guides,
        strokeIndex: stroke,
        progress,
        resumePoint: evaluator.resumePoint(),
        showHint: !finished && !active && strokeFails >= hintAfterFails,
        roundDone: finished,
      };
    },

    isLastRound: () => round === rounds.length - 1,
    totalFails: () => previousFails + evaluator.state.fails,

    nextRound() {
      if (!evaluator.state.finished || round >= rounds.length - 1) return;
      round++;
      newEvaluator();
    },

    restartRound() {
      if (!evaluator.state.finished) newEvaluator();
    },
  };
}
