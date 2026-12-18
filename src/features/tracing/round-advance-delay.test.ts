import { ROUND_DELAY_MAX_MS, ROUND_DELAY_MIN_MS, roundAdvanceDelayMs } from './round-advance-delay';

describe('roundAdvanceDelayMs', () => {
  it('waits the minimum when nothing is spoken', () => {
    expect(roundAdvanceDelayMs(0)).toBe(ROUND_DELAY_MIN_MS);
  });

  it('waits for the praise plus a breath', () => {
    // "Giỏi quá!" 0.94 s after the 250 ms voice delay
    expect(roundAdvanceDelayMs(1190)).toBe(1490);
    // "Chính xác rồi!" 1.25 s
    expect(roundAdvanceDelayMs(1500)).toBe(1800);
  });

  it('never waits longer than the maximum', () => {
    expect(roundAdvanceDelayMs(2780)).toBe(ROUND_DELAY_MAX_MS);
  });

  it('treats a bad duration as nothing spoken', () => {
    expect(roundAdvanceDelayMs(Number.NaN)).toBe(ROUND_DELAY_MIN_MS);
    expect(roundAdvanceDelayMs(-500)).toBe(ROUND_DELAY_MIN_MS);
    expect(roundAdvanceDelayMs(Number.POSITIVE_INFINITY)).toBe(ROUND_DELAY_MIN_MS);
  });
});
