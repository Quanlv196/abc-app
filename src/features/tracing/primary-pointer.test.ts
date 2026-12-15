import type { Point, TraceStroke } from '@/content/content-types';

import { createPrimaryPointer } from './primary-pointer';
import { createTraceEvaluator } from './trace-evaluator';
import { RULES } from './trace-test-fixtures';

describe('primary pointer', () => {
  it('ignores a second finger while the first is tracing', () => {
    const p = createPrimaryPointer();
    expect(p.accept(0, true)).toBe(true);
    expect(p.accept(1, false)).toBe(false);
    expect(p.isPrimary(0)).toBe(true);
    expect(p.isPrimary(1)).toBe(false);
    expect(p.release(1)).toBe(false); // lifting the extra finger changes nothing
    expect(p.release(0)).toBe(true);
  });

  it('a finger takes over from a resting palm when allowed', () => {
    const p = createPrimaryPointer();
    p.accept(0, true); // palm
    expect(p.accept(1, true)).toBe(true);
    expect(p.isPrimary(1)).toBe(true);
    expect(p.release(0)).toBe(false);
  });

  it('releaseAny reports whether something was tracked', () => {
    const p = createPrimaryPointer();
    expect(p.releaseAny()).toBe(false);
    p.accept(3, true);
    expect(p.releaseAny()).toBe(true);
    expect(p.isPrimary(3)).toBe(false);
  });

  it('points of an extra finger never reach the evaluator', () => {
    const points = Array.from({ length: 32 }, (_, i): Point => [20, 10 + (80 * i) / 31]);
    const stroke: TraceStroke = { order: 1, kind: 'line', d: '', start: [20, 10], length: 80, points };
    const ev = createTraceEvaluator([stroke], RULES);
    const pointer = createPrimaryPointer();
    const down = (id: number, at: Point) => pointer.accept(id, ev.canTakeOver(at)) && ev.down(at, 0);
    const move = (id: number, at: Point, t: number) => pointer.isPrimary(id) && ev.move(at, t);
    down(0, [20, 10]);
    down(1, [90, 90]);
    points.forEach((at, i) => {
      move(0, at, i * 50);
      move(1, [90, 90], i * 50 + 25);
    });
    expect(ev.state).toMatchObject({ finished: true, fails: 0 });
  });

  it('a palm on the start dot does not lock the child out', () => {
    const points = Array.from({ length: 32 }, (_, i): Point => [20, 10 + (80 * i) / 31]);
    const stroke: TraceStroke = { order: 1, kind: 'line', d: '', start: [20, 10], length: 80, points };
    const ev = createTraceEvaluator([stroke], RULES);
    const pointer = createPrimaryPointer();
    const down = (id: number, at: Point) => pointer.accept(id, ev.canTakeOver(at)) && ev.down(at, 0);
    down(0, [24, 8]); // palm: counts as a started stroke
    down(1, [20, 10]); // the child's finger
    expect(pointer.isPrimary(1)).toBe(true);
    points.forEach((at, i) => ev.move(at, i * 50));
    expect(pointer.release(0)).toBe(false); // the palm lifting later is ignored
    expect(ev.state).toMatchObject({ finished: true, fails: 0 });
  });
});
