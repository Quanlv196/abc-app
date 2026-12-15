import type { TraceStroke } from '@/content/content-types';

import { createTraceEvaluator } from './trace-evaluator';
import { DOT, DOWN, drag, line, RULES, types } from './trace-test-fixtures';

describe('trace evaluator auto-continue', () => {
  const next = line(2, [20, 82], [90, 82]); // starts where the first stroke completes

  it('starts the next stroke when the finger is already on its start', () => {
    const ev = createTraceEvaluator([DOWN, next], RULES);
    ev.down([20, 10], 0);
    const changes = types(drag(ev, 10, 82)).filter((t) => t !== 'progress');
    expect(changes).toEqual(['strokeDone', 'strokeStart']);
    for (let x = 20; x <= 84; x += 4) ev.move([x, 82], 2000 + x);
    expect(ev.state).toMatchObject({ finished: true, fails: 0 });
  });

  it('another finger cannot take an auto-continued stroke over', () => {
    const ev = createTraceEvaluator([DOWN, next], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 82);
    expect(ev.state).toMatchObject({ stroke: 1, active: true });
    expect(ev.canTakeOver(next.start)).toBe(false);
  });

  it('does not start it when the next start is elsewhere', () => {
    const ev = createTraceEvaluator([DOWN, line(2, [60, 10], [60, 90])], RULES);
    ev.down([20, 10], 0);
    expect(types(drag(ev, 10, 82)).at(-1)).toBe('strokeDone');
    expect(ev.isTracing()).toBe(false);
  });

  it('never starts a dot by itself', () => {
    const dot: TraceStroke = { ...DOT, start: [20, 80], center: [20, 80] };
    const ev = createTraceEvaluator([DOWN, dot], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 90);
    expect(ev.state).toMatchObject({ stroke: 1, finished: false });
  });

  it('drops it silently when the finger wanders off', () => {
    const ev = createTraceEvaluator([DOWN, next], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 82);
    expect(ev.move([20, 98], 3000)).toEqual([]); // off path, but not the child's mistake
    expect(types(ev.move([20, 98], 3400))).toEqual(['strokeReset']);
    expect(ev.state).toMatchObject({ stroke: 1, fails: 0, active: false });
  });

  it('lifting the finger midway is not a fail, the next own attempt counts normally', () => {
    const ev = createTraceEvaluator([DOWN, next], RULES);
    ev.down([20, 10], 0);
    drag(ev, 10, 82);
    for (let x = 20; x <= 60; x += 4) ev.move([x, 82], 2000 + x);
    expect(ev.up()).toEqual([]);
    expect(ev.state).toMatchObject({ stroke: 1, progress: 0, fails: 0, active: false });
    ev.down([20, 82], 3000);
    for (let x = 20; x <= 60; x += 4) ev.move([x, 82], 3000 + x);
    expect(types(ev.up())).toEqual(['strokeFailed']);
  });
});
