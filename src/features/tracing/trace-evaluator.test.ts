import type { Point, TraceStroke } from '@/content/content-types';

import { createTraceEvaluator } from './trace-evaluator';
import { DOT, DOWN, drag, line, RULES, types } from './trace-test-fixtures';
import type { TraceEvent } from './trace-types';

describe('trace evaluator', () => {
  it('asks for the start dot when touched outside startRadius, and does not trace', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    expect(types(ev.down([20, 21], 0))).toEqual(['hintStart']);
    expect(ev.move([20, 30], 16)).toEqual([]);
    expect(ev.up()).toEqual([]);
    expect(ev.state).toMatchObject({ active: false, fails: 0, progress: 0 });
  });

  it('completes a stroke at 85% and the glyph after the last stroke', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    expect(types(ev.down([20, 10], 0))).toEqual(['strokeStart']);
    expect(types(drag(ev, 10, 78))).not.toContain('strokeDone');
    expect(ev.move([20, 82], 500)).toEqual([{ type: 'strokeDone', order: 1 }, { type: 'glyphDone', fails: 0 }]);
    expect(ev.state).toMatchObject({ stroke: 1, finished: true, active: false });
    expect(ev.down([20, 10], 999)).toEqual([]);
  });

  it('forgives leaving the path for less than 400ms, fails at 400ms', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 30);
    expect(types(ev.move([60, 30], 1000))).toEqual(['offPath']);
    expect(types(ev.move([60, 30], 1399))).toEqual(['offPath']);
    expect(types(ev.move([20, 32], 1400))).toEqual(['progress']); // back on the path → clock resets
    expect(types(ev.move([60, 30], 1500))).toEqual(['offPath']);
    expect(ev.move([60, 30], 1900)).toEqual([{ type: 'strokeFailed', order: 1, fails: 1 }]);
    expect(ev.state).toMatchObject({ stroke: 0, progress: 0, active: false, fails: 1 });
  });

  it('lifting the finger midway fails, lifting right after the start does not', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 14);
    expect(ev.up()).toEqual([]);
    expect(ev.state).toMatchObject({ fails: 0, progress: 0 });
    ev.down([20, 10], 500);
    drag(ev, 10, 50);
    expect(types(ev.up())).toEqual(['strokeFailed']);
  });

  it('does not allow cutting across the shape to the end', () => {
    const points = Array.from({ length: 32 }, (_, i): Point => {
      const angle = (i / 31) * Math.PI; // wide "U", start and end 80 apart at the top
      return [50 - Math.cos(angle) * 40, 10 + Math.sin(angle) * 80];
    });
    const u: TraceStroke = { order: 1, kind: 'curve', d: '', start: points[0]!, end: points[31]!, length: 200, points };
    const ev = createTraceEvaluator([u], RULES);
    ev.down(points[0]!, 0);
    expect(types(ev.move(points[31]!, 16))).toEqual(['offPath']);
    expect(ev.state.progress).toBeLessThan(0.3);
  });

  it('accepts a quick stroke with very few touch events', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    ev.down([20, 10], 0);
    expect(types(ev.move([20, 50], 16))).toEqual(['progress']);
    expect(types(ev.move([20, 90], 32))).toEqual(['strokeDone', 'glyphDone']);
  });

  it('forgives a finger that rested off the path and comes straight back', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 30);
    ev.move([60, 30], 1000);
    expect(types(ev.move([20, 34], 3000))).toEqual(['progress']); // no events while resting
    expect(ev.state.fails).toBe(0);
  });

  it('tracing backwards from the end never completes', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    expect(types(ev.down([20, 90], 0))).toEqual(['hintStart']);
    drag(ev, 90, 10);
    expect(ev.state).toMatchObject({ stroke: 0, finished: false });
  });

  it('a dot is done by touching it, a miss is only a hint', () => {
    const ev = createTraceEvaluator([DOT], RULES);
    expect(types(ev.down([50, 21], 0))).toEqual(['hintStart']);
    expect(types(ev.down([52, 12], 10))).toEqual(['strokeDone', 'glyphDone']);
    expect(ev.state.fails).toBe(0);
  });

  it('cancel drops the stroke without a fail', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 50);
    ev.cancel();
    expect(ev.state).toMatchObject({ stroke: 0, progress: 0, fails: 0, active: false });
    expect(ev.up()).toEqual([]);
    expect(types(ev.down([20, 10], 900))).toEqual(['strokeStart']);
  });

  describe('canTakeOver', () => {
    const start = DOWN.start;

    it('allows any finger while nothing is being traced', () => {
      const ev = createTraceEvaluator([DOWN], RULES);
      expect(ev.canTakeOver([90, 90])).toBe(true);
      ev.down([90, 90], 0); // a miss does not start the stroke
      expect(ev.canTakeOver([90, 90])).toBe(true);
    });

    it('a palm resting on the start dot gives way to a finger that also lands there', () => {
      const ev = createTraceEvaluator([DOWN], RULES);
      ev.down(start, 0);
      expect(ev.canTakeOver([90, 90])).toBe(false);
      expect(ev.canTakeOver([start[0] + 4, start[1]])).toBe(true);
      ev.down(start, 900);
      drag(ev, 10, 82, 20, 900);
      expect(ev.state).toMatchObject({ finished: true, fails: 0 });
    });

    it('trembling on the far side of the start dot is neither a lock-out nor a fail', () => {
      const ev = createTraceEvaluator([DOWN], RULES);
      ev.down([20, 19], 0); // 9 units along an 80-unit stroke
      ev.move([21, 20], 16);
      expect(ev.state.progress).toBeGreaterThan(0.1);
      expect(ev.canTakeOver(start)).toBe(true);
      expect(ev.up()).toEqual([]);
      expect(ev.state.fails).toBe(0);
    });

    it('a stroke well under way is never taken over', () => {
      const ev = createTraceEvaluator([DOWN], RULES);
      ev.down(start, 0);
      drag(ev, 10, 30);
      expect(ev.canTakeOver(start)).toBe(false);
    });
  });

  describe('boundaries', () => {
    const pts = DOWN.points!;

    it('a point exactly tolerance away from the path is still on it, a hair further is off', () => {
      const ev = createTraceEvaluator([DOWN], RULES);
      ev.down(pts[0]!, 0);
      for (let k = 1; k <= 8; k++) ev.move(pts[k]!, k * 16);
      expect(types(ev.move([pts[8]![0] + RULES.tolerance, pts[8]![1]], 200))).toEqual(['progress']);
      expect(types(ev.move([pts[8]![0] + RULES.tolerance + 0.5, pts[8]![1]], 216))).toEqual(['offPath']);
    });

    it('completes at completeAt (0.85): point 26 of 31 is not enough, point 27 is', () => {
      const ev = createTraceEvaluator([DOWN], RULES);
      ev.down(pts[0]!, 0);
      for (let k = 1; k <= 26; k++) expect(types(ev.move(pts[k]!, k * 16))).not.toContain('strokeDone');
      expect(types(ev.move(pts[27]!, 27 * 16))).toEqual(['strokeDone', 'glyphDone']);
    });

    it('a glyph keeps the fails of every stroke in its glyphDone', () => {
      const second = line(2, [60, 10], [60, 90]);
      const ev = createTraceEvaluator([DOWN, second], RULES);
      ev.down(pts[0]!, 0);
      for (let k = 1; k <= 5; k++) ev.move(pts[k]!, k * 16);
      expect(types(ev.up())).toEqual(['strokeFailed']); // lifted at ~16%: a real fail
      ev.down(pts[0]!, 500);
      for (let k = 1; k < 32; k++) ev.move(pts[k]!, 500 + k * 16);
      expect(ev.state).toMatchObject({ stroke: 1, fails: 1 });
      ev.down([60, 10], 1200);
      const events: TraceEvent[] = [];
      for (const p of second.points!) events.push(...ev.move(p, 1200 + events.length * 16));
      expect(events.at(-1)).toEqual({ type: 'glyphDone', fails: 1 });
    });

    it('a dot without a center is hit at its start point', () => {
      const dot: TraceStroke = { order: 1, kind: 'dot', d: '', start: [50, 10], length: 0 };
      const ev = createTraceEvaluator([dot], RULES);
      expect(types(ev.down([52, 12], 0))).toEqual(['strokeDone', 'glyphDone']);
    });
  });
});
