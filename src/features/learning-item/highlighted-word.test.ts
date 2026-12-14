import { getLetters } from '@/content/content-loader';

import { splitHighlighted } from './highlighted-word';

describe('splitHighlighted', () => {
  it('marks the code point at each highlight index (NFC)', () => {
    const parts = splitHighlighted('cái áo', [4]);
    expect(parts.filter((p) => p.marked).map((p) => p.text)).toEqual(['á']);
  });

  it('works for decomposed (NFD) input', () => {
    const parts = splitHighlighted('cái áo'.normalize('NFD'), [4]);
    expect(parts).toHaveLength(6);
    expect(parts[4]).toEqual({ text: 'á', marked: true });
  });

  it('every content letter highlights a letter of its keyword', () => {
    getLetters().forEach((l) => {
      const marked = splitHighlighted(l.example.word, l.example.highlight).filter((p) => p.marked);
      expect(marked.length).toBeGreaterThan(0);
      marked.forEach((p) => expect(p.text.trim()).not.toBe(''));
    });
  });
});
