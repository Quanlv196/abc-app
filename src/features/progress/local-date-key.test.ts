import { localDateKey } from './local-date-key';

describe('localDateKey', () => {
  it('formats local date with zero padding', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('uses local time, not UTC (early morning stays the same local day)', () => {
    const early = new Date(2026, 11, 14, 0, 30);
    expect(localDateKey(early)).toBe('2026-12-14');
  });
});
