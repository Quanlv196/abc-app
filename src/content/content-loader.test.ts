import gamesJson from '../../content/games.json';

import { getChoiceGames, getGame, getLearningItem, getPlayableGames, getLetter, getLetters, getNextItem, getNumber, getNumbers, getPrompt, getShapeLevels, getShapes } from './content-loader';
import { validateLetters, validateNumbers } from './content-validator';

describe('content loader', () => {
  it('loads 29 letters and 11 numbers sorted by order with unique ids', () => {
    const letters = getLetters();
    const numbers = getNumbers();
    expect(letters).toHaveLength(29);
    expect(numbers).toHaveLength(11);
    expect(new Set(letters.map((l) => l.id)).size).toBe(29);
    expect(new Set(numbers.map((n) => n.id)).size).toBe(11);
    expect(letters.map((l) => l.order)).toEqual([...letters.map((l) => l.order)].sort((a, b) => a - b));
  });

  it('accepts number-0 with countObject null', () => {
    expect(getNumber('number-0')?.countObject).toBeNull();
    expect(getNumber('number-3')?.countObject?.label).toBe('quả táo');
  });

  it('maps telex ids to Vietnamese letters', () => {
    expect(getLetter('letter-aw')?.char).toBe('ă');
    expect(getLetter('letter-dd')?.char).toBe('đ');
  });

  it('highlight indexes are valid code points of the NFC word', () => {
    getLetters().forEach((l) => {
      const chars = Array.from(l.example.word.normalize('NFC'));
      l.example.highlight.forEach((i) => expect(chars[i]).toBeDefined());
    });
  });

  it('finds an item of any type by id', () => {
    expect(['letter-a', 'number-3', 'shape-tron'].map((id) => getLearningItem(id)?.type)).toEqual(['letter', 'number', 'shape']);
    expect(getLearningItem('shape-nope')).toBeUndefined();
  });

  it('exposes prompts', () => {
    expect(getPrompt('letter-is')?.file).toBe('assets/audio/prompts/letter-is.mp3');
    expect(getPrompt('nope')).toBeUndefined();
  });
});

describe('games', () => {
  it('lists the "choose an answer" games, not the tracing ones', () => {
    expect(getChoiceGames().map((g) => g.id)).toEqual([
      'game-listen-choose-letter',
      'game-listen-choose-number',
      'game-count-choose',
      'game-shape-listen-choose',
      'game-shape-find-object',
    ]);
    expect(getGame('game-count-choose')?.type).toBe('count_choose');
    expect(getPlayableGames().map((g) => g.id)).toEqual([...getChoiceGames().map((g) => g.id), 'game-shape-build']);
    expect(getGame('game-shape-build')?.type).toBe('build_picture');
    expect(getGame('game-trace-letter')).toBeUndefined();
    expect(getGame('nope')).toBeUndefined();
  });

  it('hides the shape games that have no screen yet, though the package has them', () => {
    const shapeGames = gamesJson.games.filter((g) => g.id.startsWith('game-shape-'));
    expect(shapeGames).toHaveLength(6);
    const shown = shapeGames.filter((g) => getGame(g.id)).map((g) => g.type);
    expect(shown).toEqual(['listen_choose', 'find_object', 'build_picture']);
  });
});

describe('content validator', () => {
  const good = () => JSON.parse(JSON.stringify(getNumbers())) as unknown[];

  it('strict mode throws on an invalid item', () => {
    const items = good();
    (items[2] as { audio: unknown }).audio = null;
    expect(() => validateNumbers(items, true)).toThrow(/number-2 invalid: audio missing/);
  });

  it('non-strict mode drops invalid items and keeps the rest', () => {
    const items = good();
    (items[2] as { digit: unknown }).digit = 5;
    expect(validateNumbers(items, false)).toHaveLength(10);
  });

  it('rejects duplicate ids', () => {
    const items = good();
    items.push(items[0]);
    expect(() => validateNumbers(items, true)).toThrow(/duplicate id/);
    expect(validateNumbers(items, false)).toHaveLength(11);
  });

  it('rejects out-of-range highlight and non-array input', () => {
    const letters = JSON.parse(JSON.stringify(getLetters())) as { example: { highlight: number[] } }[];
    letters[0]!.example.highlight = [99];
    expect(() => validateLetters(letters, true)).toThrow(/example.highlight/);
    expect(validateLetters({}, false)).toEqual([]);
  });

  it('reports an unknown trace.<case>.guides value', () => {
    const letters = JSON.parse(JSON.stringify(getLetters())) as { trace: { lower: { guides: string } } }[];
    letters[0]!.trace.lower.guides = 'bogus';
    expect(() => validateLetters(letters, true)).toThrow(/trace\.lower\.guides/);
    expect(validateLetters(letters, false)).toHaveLength(28);
  });
});

describe('getNextItem', () => {
  it('goes to the next letter in order', () => {
    expect(getNextItem(getLetter('letter-a')!)?.id).toBe('letter-aw');
  });

  it('goes to the next number, never to a letter', () => {
    const numbers = getNumbers();
    expect(getNextItem(numbers[0]!)?.id).toBe(numbers[1]!.id);
    expect(getNextItem(numbers[0]!)?.type).toBe('number');
  });

  it('goes to the next shape', () => {
    const shapes = getShapes();
    expect(getNextItem(shapes[0]!)).toBe(shapes[1]);
    expect(getNextItem(shapes.at(-1)!)).toBeUndefined();
  });

  it('has no next item after the last letter or the last number', () => {
    expect(getNextItem(getLetters().at(-1)!)).toBeUndefined();
    expect(getNextItem(getNumbers().at(-1)!)).toBeUndefined();
  });
});

describe('getShapeLevels', () => {
  it('groups the 12 shapes into the 3 named levels of shapes.json, in order', () => {
    const levels = getShapeLevels();
    expect(levels.map((l) => [l.level, l.name, l.shapes.length])).toEqual([
      [1, 'Hình cơ bản', 4],
      [2, 'Hình vui', 4],
      [3, 'Hình nâng cao', 4],
    ]);
    expect(levels.flatMap((l) => l.shapes)).toEqual(getShapes());
  });
});
