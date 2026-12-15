import { getLetters, getNumbers } from '@/content/content-loader';

import { buildLearnedPool } from './learned-pool';

const letters = getLetters();
const pool = (ids: string[], min = 3) => buildLearnedPool(letters, new Set(ids), min).map((i) => i.id);

describe('buildLearnedPool', () => {
  it('nothing learned: the first items in teaching order', () => {
    expect(pool([])).toEqual(letters.slice(0, 3).map((l) => l.id));
  });

  it('1 or 2 learned: topped up with unlearned items in teaching order', () => {
    expect(pool(['letter-m'])).toEqual(['letter-m', 'letter-a', 'letter-aw']);
    expect(pool(['letter-a', 'letter-m'])).toEqual(['letter-a', 'letter-m', 'letter-aw']);
  });

  it('enough learned: only learned items, all of them', () => {
    expect(pool(['letter-a', 'letter-m', 'letter-x'])).toEqual(['letter-a', 'letter-m', 'letter-x']);
    expect(pool(['letter-a', 'letter-b', 'letter-m', 'letter-x'])).toHaveLength(4);
  });

  it('ignores learned ids of the other type', () => {
    const ids = buildLearnedPool(getNumbers(), new Set(['letter-a', 'letter-b', 'letter-c', 'number-5']), 3).map((i) => i.id);
    expect(ids).toEqual(['number-5', 'number-0', 'number-1']);
  });
});
