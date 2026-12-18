/**
 * `resumeOnLift` (shapes): lifting the finger, a fail or an interruption keep what was
 * traced, and the stroke goes on from where it stopped. Without the flag nothing changes.
 */
import { createTraceEvaluator } from './trace-evaluator';
import { DOT, DOWN, drag, line, RULES, types } from './trace-test-fixtures';

const RESUME = { ...RULES, resumeOnLift: true };

describe('trace evaluator with resumeOnLift', () => {
  it('lifting midway keeps the progress, no fail, and touching where it stopped goes on', () => {
    const ev = createTraceEvaluator([DOWN], RESUME);
    ev.down([20, 10], 0);
    drag(ev, 10, 50);
    expect(ev.up()).toEqual([]);
    const kept = ev.state.progress;
    expect(kept).toBeGreaterThan(0.4);
    expect(ev.state).toMatchObject({ active: false, fails: 0 });

    const at = ev.resumePoint()!;
    expect(at[1]).toBeCloseTo(10 + 80 * kept, 5);
    expect(types(ev.down([20, at[1] + 2], 1000))).toEqual(['strokeStart']);
    expect(ev.state.progress).toBe(kept);
    expect(types(drag(ev, 54, 82, 20, 1016))).toContain('glyphDone');
    expect(ev.state).toMatchObject({ finished: true, fails: 0 });
  });

  it('touching far from where it stopped (e.g. back on the start) only asks for the dot', () => {
    const ev = createTraceEvaluator([DOWN], RESUME);
    ev.down([20, 10], 0);
    drag(ev, 10, 50);
    ev.up();
    const kept = ev.state.progress;
    expect(ev.down([20, 10], 1000)).toEqual([{ type: 'hintStart', order: 1 }]);
    expect(ev.state).toMatchObject({ active: false, progress: kept });
  });

  it('off the path for 400ms is still a fail, but keeps the progress', () => {
    const ev = createTraceEvaluator([DOWN], RESUME);
    ev.down([20, 10], 0);
    drag(ev, 10, 50);
    const kept = ev.state.progress;
    ev.move([60, 50], 1000);
    expect(ev.move([60, 50], 1400)).toEqual([{ type: 'strokeFailed', order: 1, fails: 1 }]);
    expect(ev.state).toMatchObject({ active: false, fails: 1, progress: kept });
    expect(types(ev.down(ev.resumePoint()!, 2000))).toEqual(['strokeStart']);
  });

  it('an interruption keeps the progress', () => {
    const ev = createTraceEvaluator([DOWN], RESUME);
    ev.down([20, 10], 0);
    drag(ev, 10, 50);
    const kept = ev.state.progress;
    ev.cancel();
    expect(ev.state).toMatchObject({ active: false, fails: 0, progress: kept });
  });

  it('the resume point is the start before anything is traced, and the next start after a stroke', () => {
    const second = line(2, [60, 10], [60, 90]);
    const ev = createTraceEvaluator([DOWN, second], RESUME);
    expect(ev.resumePoint()).toEqual([20, 10]);
    ev.down([20, 10], 0);
    drag(ev, 10, 90);
    expect(ev.state).toMatchObject({ stroke: 1, progress: 0 });
    expect(ev.resumePoint()).toEqual([60, 10]);
  });

  it('a palm may take over only near where the stroke was picked up again', () => {
    const ev = createTraceEvaluator([DOWN], RESUME);
    ev.down([20, 10], 0);
    drag(ev, 10, 50);
    ev.up();
    const at = ev.resumePoint()!;
    ev.down(at, 1000);
    expect(ev.canTakeOver([20, 10])).toBe(false);
    expect(ev.canTakeOver([at[0] + 3, at[1]])).toBe(true);
  });

  it('a touch that never really drew (trembling past the dot) leaves nothing behind', () => {
    const ev = createTraceEvaluator([DOWN], RESUME);
    ev.down([20, 19], 0);
    ev.move([21, 20], 16);
    expect(ev.state.progress).toBeGreaterThan(0);
    ev.up();
    expect(ev.state).toMatchObject({ progress: 0, fails: 0 });
    expect(ev.resumePoint()).toEqual([20, 10]);
  });

  it('dots are unchanged', () => {
    const ev = createTraceEvaluator([DOT], RESUME);
    expect(types(ev.down([80, 80], 0))).toEqual(['hintStart']);
    expect(types(ev.down([50, 12], 16))).toEqual(['strokeDone', 'glyphDone']);
  });
});

describe('trace evaluator without resumeOnLift (letters, numbers)', () => {
  it('lifting midway fails and starts over from the start dot', () => {
    const ev = createTraceEvaluator([DOWN], { ...RULES, resumeOnLift: false });
    ev.down([20, 10], 0);
    drag(ev, 10, 50);
    expect(types(ev.up())).toEqual(['strokeFailed']);
    expect(ev.state).toMatchObject({ progress: 0, fails: 1 });
    expect(ev.resumePoint()).toEqual([20, 10]);
    expect(types(ev.down([20, 50], 1000))).toEqual(['hintStart']);
  });

  it('a finger taking over from a palm past the start dot starts the stroke afresh', () => {
    const ev = createTraceEvaluator([DOWN], RULES);
    ev.down([20, 19], 0); // palm on the far side of the dot
    ev.move([21, 20], 16);
    expect(ev.state.progress).toBeGreaterThan(0);
    expect(ev.canTakeOver([20, 10])).toBe(true);
    expect(types(ev.down([20, 10], 32))).toEqual(['strokeStart']);
    expect(ev.state).toMatchObject({ progress: 0, active: true });
  });
});
