import { boardGeometry, glyphScaleFor, LOWER_GLYPH_SCALE, TRACE_BOX } from './trace-types';

describe('boardGeometry', () => {
  it('maps the 100 box to the board minus a 4-unit margin on each side', () => {
    const size = 540;
    const { scale, offset } = boardGeometry(size);
    expect(scale).toBeCloseTo(size / (TRACE_BOX + 8));
    expect(offset).toBeCloseTo(4 * scale);
    // the box's far edge lands symmetrically to the near one
    expect(offset + TRACE_BOX * scale).toBeCloseTo(size - offset);
  });

  it('is an identity-sized board at 108 px', () => {
    expect(boardGeometry(108)).toEqual({ scale: 1, offset: 4 });
  });
});

describe('glyphScaleFor', () => {
  it('shrinks only lower case glyphs (Tập viết lines)', () => {
    expect(glyphScaleFor('guidesLower')).toBe(LOWER_GLYPH_SCALE);
    expect(LOWER_GLYPH_SCALE).toBeLessThan(1);
    expect(glyphScaleFor('guides')).toBe(1);
    expect(glyphScaleFor(null)).toBe(1);
  });
});
