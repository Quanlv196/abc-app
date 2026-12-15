import { extendToday } from '@/features/progress/progress-actions';
import { createEmptyRoot } from '@/features/progress/progress-defaults';
import type { ProgressRoot } from '@/features/progress/progress-types';

import { accumulate, createUsageTracker, isActivityPath, isLimitReached, mustRestNow } from './daily-usage-tracker';

const TODAY = '2026-12-15';
const rootWith = (limit: number | null, used: number, extra = 0): ProgressRoot => ({
  ...createEmptyRoot(),
  settings: { dailyLimitMinutes: limit, sfxEnabled: true },
  device: { dailySeconds: { [TODAY]: used }, extraSeconds: extra ? { [TODAY]: extra } : {} },
});

describe('accumulate', () => {
  it.each([
    ['first tick', null, 5_000, 0],
    ['normal tick', 1_000, 6_000, 5_000],
    ['clock set back', 6_000, 1_000, 0],
    ['frozen page', 1_000, 3_600_000, 10_000],
  ])('%s', (_name, last, now, expected) => {
    expect(accumulate(last, now)).toBe(expected);
  });
});

describe('daily limit', () => {
  it('is never reached while switched off', () => {
    expect(isLimitReached(rootWith(null, 999_999), TODAY)).toBe(false);
    expect(mustRestNow(rootWith(null, 999_999), TODAY, true)).toBe(false);
  });

  it('is reached at limit + extra, and only on that day', () => {
    expect(isLimitReached(rootWith(10, 599), TODAY)).toBe(false);
    expect(isLimitReached(rootWith(10, 600), TODAY)).toBe(true);
    expect(isLimitReached(rootWith(10, 600, 300), TODAY)).toBe(false);
    expect(isLimitReached(rootWith(10, 900, 300), TODAY)).toBe(true);
    expect(isLimitReached(rootWith(10, 600), '2026-12-16')).toBe(false);
  });

  it('a running activity gets up to 3 more minutes', () => {
    expect(mustRestNow(rootWith(10, 600), TODAY, false)).toBe(true);
    expect(mustRestNow(rootWith(10, 600), TODAY, true)).toBe(false);
    expect(mustRestNow(rootWith(10, 779), TODAY, true)).toBe(false);
    expect(mustRestNow(rootWith(10, 780), TODAY, true)).toBe(true);
  });

  it('an extension gives its full minutes, also after the grace time was used', () => {
    const after = extendToday(rootWith(10, 780), TODAY, 10);
    const later = (seconds: number) => ({ ...after, device: { ...after.device, dailySeconds: { [TODAY]: 780 + seconds } } });
    expect(isLimitReached(later(599), TODAY)).toBe(false);
    expect(isLimitReached(later(600), TODAY)).toBe(true);
  });
});

describe('isActivityPath', () => {
  it.each(['/trace/letter-a', '/games/listen-choose', '/games/count-choose', '/lesson-complete', '/stickers/new'])('%s may finish', (path) => {
    expect(isActivityPath(path)).toBe(true);
  });
  it.each(['/home', '/letters', '/letters/letter-a', '/games', '/games/', '/stickers', '/numbers/number-3'])('%s may not', (path) => {
    expect(isActivityPath(path)).toBe(false);
  });
});

describe('usage tracker', () => {
  const setup = () => {
    const flushed: number[] = [];
    return { flushed, tracker: createUsageTracker((s) => flushed.push(s)) };
  };

  it('flushes every 15 s and the rest on pause, without losing fractions', () => {
    const { flushed, tracker } = setup();
    tracker.resume(0);
    for (let t = 5_100; t <= 20_400; t += 5_100) tracker.tick(t);
    expect(flushed).toEqual([15]); // 15.3 s counted at the third tick
    tracker.pause(21_000);
    expect(flushed).toEqual([15, 6]);
  });

  it('counts nothing in the background', () => {
    const { flushed, tracker } = setup();
    tracker.resume(0);
    tracker.pause(8_000);
    tracker.tick(60_000); // timers may still fire while hidden
    tracker.pause(70_000);
    tracker.resume(100_000);
    tracker.pause(103_000);
    expect(flushed).toEqual([8, 3]);
  });

  it('a second resume without a pause keeps the running time', () => {
    const { flushed, tracker } = setup();
    tracker.resume(0);
    tracker.resume(4_000);
    tracker.pause(5_000);
    expect(flushed).toEqual([5]);
  });

  it('short background toggles keep their fractions until a whole second is reached', () => {
    const { flushed, tracker } = setup();
    tracker.resume(0);
    tracker.pause(400); // 0.4 s: nothing to flush yet
    expect(flushed).toEqual([]);
    tracker.resume(10_000);
    tracker.pause(10_600); // 0.4 + 0.6 = 1.0 s
    expect(flushed).toEqual([1]);
  });

  it('a frozen page for hours adds at most 10 s, then counting goes on normally', () => {
    const { flushed, tracker } = setup();
    tracker.resume(0);
    tracker.tick(5_000);
    tracker.tick(9 * 3_600_000); // 5 s + 10 s cap
    expect(flushed).toEqual([15]);
    tracker.pause(9 * 3_600_000 + 4_000);
    expect(flushed).toEqual([15, 4]);
  });

  it('a clock set back never subtracts time and counting restarts from the new clock', () => {
    const { flushed, tracker } = setup();
    tracker.resume(20_000);
    tracker.tick(5_000); // clock went back 15 s: nothing counted
    expect(flushed).toEqual([]);
    tracker.pause(8_000);
    expect(flushed).toEqual([3]);
  });

  it('a pause without a running timer flushes nothing', () => {
    const { flushed, tracker } = setup();
    tracker.pause(1_000);
    tracker.tick(2_000);
    expect(flushed).toEqual([]);
  });
});

describe('extension after the limit (repeated)', () => {
  it('two 10-minute extensions after the limit give 20 minutes counted from now', () => {
    const once = extendToday(rootWith(10, 780), TODAY, 10);
    const twice = extendToday(once, TODAY, 10);
    const at = (seconds: number) => ({ ...twice, device: { ...twice.device, dailySeconds: { [TODAY]: seconds } } });
    expect(isLimitReached(at(780 + 1199), TODAY)).toBe(false);
    expect(isLimitReached(at(780 + 1200), TODAY)).toBe(true);
  });

  it('below the limit an extension adds its minutes to what is left, and repeats keep adding', () => {
    // Open question: over the limit the extension counts from now, below it on top of the rest.
    const twice = extendToday(extendToday(rootWith(10, 300), TODAY, 10), TODAY, 10);
    const at = (seconds: number) => ({ ...twice, device: { ...twice.device, dailySeconds: { [TODAY]: seconds } } });
    expect(isLimitReached(at(1799), TODAY)).toBe(false); // 10 min + 2 x 10 min = 30 min allowed
    expect(isLimitReached(at(1800), TODAY)).toBe(true);
  });
});
