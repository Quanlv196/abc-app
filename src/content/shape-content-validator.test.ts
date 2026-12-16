import { getPuzzles, getShape, getShapes } from './content-loader';
import type { Puzzle, ShapeItem } from './shape-content-types';
import { validatePuzzles, validateShapes } from './shape-content-validator';

const copy = <T>(value: T) => JSON.parse(JSON.stringify(value)) as T;
const shapes = () => copy(getShapes()) as ShapeItem[];
const puzzles = () => copy(getPuzzles()) as Puzzle[];
const shapeIds = new Set(getShapes().map((s) => s.id));

describe('shapes', () => {
  it('loads 12 shapes sorted by order, 4 per level', () => {
    expect(getShapes().map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect([1, 2, 3].map((level) => getShapes().filter((s) => s.level === level).length)).toEqual([4, 4, 4]);
    expect(getShape('shape-tron')?.name).toBe('Hình tròn');
    expect(getShape('nope')).toBeUndefined();
  });

  it.each<[string, (s: ShapeItem) => void]>([
    ['id', (s) => (s.id = 'tron')],
    ['type', (s) => (s.type = 'letter' as 'shape')],
    ['order', (s) => (s.order = NaN)],
    ['level', (s) => (s.level = 4 as 3)],
    ['name', (s) => (s.name = '')],
    ['sides/corners/countable', (s) => (s.sides = null as never)],
    ['color', (s) => (s.color.fill = '')],
    ['nameAudio', (s) => (s.nameAudio.file = 'https://example.com/a.mp3')],
    ['description', (s) => (s.description.text = '')],
    ['description.audio', (s) => (s.description.audio = null as never)],
    ['image.png', (s) => (s.image.png = '')],
    ['geometry.unitPath', (s) => (s.geometry.unitPath = '')],
    ['examples', (s) => (s.examples = [])],
    ['examples[0].image', (s) => (s.examples[0]!.image = null as never)],
    ['examples[0].audio', (s) => (s.examples[0]!.audio = null as never)],
    ['confusableWith', (s) => (s.confusableWith = [''])],
    ['trace.strokes', (s) => (s.trace.strokes = [])],
  ])('rejects a shape with a bad %s: throws in dev, drops only that one in production', (field, spoil) => {
    const items = shapes();
    spoil(items[0]!);
    expect(() => validateShapes(items, true)).toThrow(field);
    expect(validateShapes(items, false)).toHaveLength(11);
  });
});

describe('puzzles', () => {
  it('loads 7 puzzles in content order', () => {
    expect(getPuzzles()).toHaveLength(7);
    expect(getPuzzles()[0]?.id).toBe('puzzle-ngoi-nha');
  });

  it.each<[string, (p: Puzzle) => void]>([
    ['id', (p) => (p.id = 'ngoi-nha')],
    ['name', (p) => (p.name = '')],
    ['image.png', (p) => (p.image = null as never)],
    ['level', (p) => (p.level = 0 as 1)],
    ['pieces', (p) => (p.pieces = [])],
    ['pieces[0].shape', (p) => (p.pieces[0]!.shape = 'shape-nope')],
    ['pieces[0].width', (p) => (p.pieces[0]!.width = 0)],
    ['pieces[0].color', (p) => (p.pieces[0]!.color = '')],
    ['pieces[0].order', (p) => (p.pieces[0]!.x = NaN)],
  ])('rejects a puzzle with bad %s', (field, spoil) => {
    const items = puzzles();
    spoil(items[0]!);
    expect(() => validatePuzzles(items, shapeIds, true)).toThrow(field);
    expect(validatePuzzles(items, shapeIds, false)).toHaveLength(6);
  });

  it('drops the pictures that need a shape which cannot be drawn', () => {
    const noStar = new Set([...shapeIds].filter((id) => id !== 'shape-ngoi-sao'));
    expect(validatePuzzles(puzzles(), noStar, false).map((p) => p.id)).not.toContain('puzzle-cay-thong');
  });
});
