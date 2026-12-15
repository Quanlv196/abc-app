import { nextStreak } from './streak-rules';

describe('nextStreak', () => {
  it.each([
    ['first ever activity', 0, null, '2026-12-15', 1],
    ['again today', 3, '2026-12-15', '2026-12-15', 3],
    ['active yesterday', 3, '2026-12-14', '2026-12-15', 4],
    ['one day missed', 3, '2026-12-13', '2026-12-15', 1],
    ['over a month end', 4, '2026-11-30', '2026-12-01', 5],
    ['over a year end', 4, '2026-12-31', '2027-01-01', 5],
    ['29 February', 1, '2028-02-29', '2028-03-01', 2],
    ['28 February, not a leap year', 1, '2026-02-28', '2026-03-01', 2],
    ['device clock moved back', 6, '2026-12-20', '2026-12-15', 1],
    ['unreadable stored date', 6, 'hôm qua', '2026-12-15', 1],
    ['today but streak lost from storage', 0, '2026-12-15', '2026-12-15', 1],
  ])('%s', (_label, streak, last, today, expected) => {
    expect(nextStreak(streak, last, today)).toBe(expected);
  });
});
