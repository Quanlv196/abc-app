import { getLetter, getNumber, getShape } from '@/content/content-loader';

import { itemInSentence, itemLabel } from './item-labels';

describe('item labels', () => {
  it('names a letter, a number and a shape', () => {
    const items = [getLetter('letter-aw')!, getNumber('number-3')!, getShape('shape-tron')!];
    expect(items.map(itemLabel)).toEqual(['ă', '3', 'Hình tròn']);
    expect(items.map(itemInSentence)).toEqual(['chữ ă', 'số 3', 'hình tròn']);
  });
});
