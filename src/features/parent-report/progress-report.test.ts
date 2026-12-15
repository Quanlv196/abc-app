import { averageMinutes, topConfusedPairs, weekUsage } from './progress-report';

describe('weekUsage', () => {
  // 2026-12-14 is a Monday.
  const usage = { '2026-12-13': 6000, '2026-12-14': 600, '2026-12-16': 90, '2026-12-20': 300, '2026-12-21': 6000 };

  it.each(['2026-12-14', '2026-12-16', '2026-12-20'])('seen on %s: Monday to Sunday of that week', (today) => {
    const days = weekUsage(usage, today);
    expect(days.map((d) => d.label)).toEqual(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']);
    expect(days.map((d) => d.minutes)).toEqual([10, 0, 1.5, 0, 0, 0, 5]);
  });

  it('works across the end of a year', () => {
    const days = weekUsage({ '2026-12-31': 60, '2027-01-01': 120 }, '2027-01-02');
    expect(days.map((d) => d.minutes)).toEqual([0, 0, 0, 1, 2, 0, 0]);
  });
});

describe('averageMinutes', () => {
  it('ignores days without learning (the Figma example)', () => {
    const days = [10, 14, 8, 15, 12, 0, 9].map((minutes) => ({ label: '', minutes }));
    expect(averageMinutes(days)).toBe(11);
  });

  it('is 0 for an empty week', () => {
    expect(averageMinutes(weekUsage({}, '2026-12-15'))).toBe(0);
  });
});

describe('topConfusedPairs', () => {
  it('joins both directions, keeps the more frequent one, most frequent pairs first', () => {
    expect(
      topConfusedPairs({
        'letter-b|letter-d': 1,
        'letter-d|letter-b': 3,
        'letter-o|letter-ow': 6,
        'letter-u|letter-uw': 2,
        'number-6|number-9': 2,
        'letter-a|letter-aw': 1,
      }),
    ).toEqual([
      ['letter-o', 'letter-ow'],
      ['letter-d', 'letter-b'],
      ['letter-u', 'letter-uw'],
    ]);
  });

  it('a single slip is not shown, two slips in opposite directions are', () => {
    expect(topConfusedPairs({ 'letter-a|letter-aw': 1 })).toEqual([]);
    expect(topConfusedPairs({ 'letter-a|letter-aw': 1, 'letter-aw|letter-a': 1 })).toHaveLength(1);
    expect(topConfusedPairs({})).toEqual([]);
  });

  it('ranks by the total of both directions, not by the bigger single direction', () => {
    expect(
      topConfusedPairs({ 'letter-a|letter-x': 2, 'letter-x|letter-a': 2, 'letter-b|letter-y': 3 }),
    ).toEqual([
      ['letter-a', 'letter-x'],
      ['letter-b', 'letter-y'],
    ]);
  });

  it('ignores malformed keys without throwing, even with high counts', () => {
    expect(
      topConfusedPairs({
        'letter-a': 9, // no separator
        '|letter-b': 9, // empty target
        'letter-a|': 9, // empty picked
        '': 9,
        '|': 9,
      }),
    ).toEqual([]);
  });

  it('keeps at most three pairs', () => {
    const many = Object.fromEntries(
      ['a', 'b', 'c', 'd', 'e'].map((id, i) => [`letter-${id}|letter-z${id}`, 5 - i]),
    );
    expect(topConfusedPairs(many)).toHaveLength(3);
  });
});
