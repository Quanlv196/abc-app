import { normalizeRoot } from '@/features/progress/normalize-profile';
import { createEmptyRoot } from '@/features/progress/progress-defaults';

import { cooldownSecondsLeft, OPEN_GATE, registerFail } from './gate-cooldown';

const NOW = 1_800_000_000_000;
const failTimes = (times: number) => {
  let gate = OPEN_GATE;
  for (let i = 0; i < times; i++) gate = registerFail(gate, NOW);
  return gate;
};

describe('gate cooldown', () => {
  it.each([
    [1, 0],
    [2, 0],
    [3, 30],
    [4, 0],
    [5, 0],
    [6, 120],
    [9, 120],
  ])('after %i wrong answers: %i s', (fails, seconds) => {
    expect(cooldownSecondsLeft(failTimes(fails), NOW)).toBe(seconds);
  });

  it('counts down and opens by itself', () => {
    const gate = failTimes(3);
    expect(cooldownSecondsLeft(gate, NOW + 29_001)).toBe(1);
    expect(cooldownSecondsLeft(gate, NOW + 30_000)).toBe(0);
  });

  it('shows whole seconds rounded up, so a 0.5 s wait still shows 1', () => {
    const gate = failTimes(3);
    expect(cooldownSecondsLeft(gate, NOW + 29_500)).toBe(1);
    expect(cooldownSecondsLeft(gate, NOW + 1)).toBe(30);
  });

  it('survives a reload (stored and normalized)', () => {
    const stored = JSON.parse(JSON.stringify({ ...createEmptyRoot(), parentGate: failTimes(3) })) as unknown;
    expect(cooldownSecondsLeft(normalizeRoot(stored).parentGate, NOW + 10_000)).toBe(20);
  });

  it('a clock set back by a day does not lock the gate', () => {
    expect(cooldownSecondsLeft(failTimes(6), NOW - 86_400_000)).toBe(0);
  });
});
