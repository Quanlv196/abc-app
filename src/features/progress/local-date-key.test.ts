import { localDateKey, previousDateKey } from './local-date-key';

describe('localDateKey', () => {
  it('formats local date with zero padding', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('uses local time, not UTC (early morning stays the same local day)', () => {
    const early = new Date(2026, 11, 14, 0, 30);
    expect(localDateKey(early)).toBe('2026-12-14');
  });
});

describe('previousDateKey', () => {
  it.each([
    ['2026-12-15', '2026-12-14'],
    ['2026-12-01', '2026-11-30'],
    ['2027-01-01', '2026-12-31'],
    ['2028-03-01', '2028-02-29'],
  ])('%s → %s', (key, expected) => {
    expect(previousDateKey(key)).toBe(expected);
  });
});
