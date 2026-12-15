import rewardsJson from '../../../content/rewards.json';

import { getTracing } from '@/content/content-loader';

import { starsFromRule } from './star-rules';

describe('starsFromRule', () => {
  const tables = [
    ['tracing.json (failsMax)', getTracing().stars.rule],
    ['rewards.json (mistakesMax)', rewardsJson.stars.rule],
  ] as const;

  it.each(tables)('%s: 0 → 3, 1–2 → 2, 3+ → 1', (_name, rule) => {
    expect([0, 1, 2, 3, 99].map((n) => starsFromRule(n, rule))).toEqual([3, 2, 2, 1, 1]);
  });

  it('never gives 0 stars, even with an empty or odd table', () => {
    expect(starsFromRule(5, [])).toBe(1);
    expect(starsFromRule(5, [{ failsMax: 2, stars: 3 }])).toBe(1);
    expect(starsFromRule(0, [{ failsMax: null, stars: 0 }])).toBe(1);
  });
});
