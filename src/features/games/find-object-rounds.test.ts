import { getGame, getShape, getShapes } from '@/content/content-loader';
import type { FindObjectGame } from '@/content/content-types';
import type { ShapeItem } from '@/content/shape-content-types';
import { createSeededRandom } from '@/features/tracing/seeded-random';

import { ALSO_LOOKS_LIKE, generateFindObjectRounds, isFairDistractor } from './find-object-rounds';

const game = getGame('game-shape-find-object') as FindObjectGame;
const SEEDS = Array.from({ length: 500 }, (_, i) => i);
const shape = (id: string) => getShape(id)!;
const LEARNED_SETS: string[][] = [
  [],
  ['shape-vuong'],
  ['shape-tron', 'shape-vuong', 'shape-tam-giac', 'shape-chu-nhat'],
  getShapes().map((s) => s.id),
];

describe('find-object rounds', () => {
  it('is a choice game with 3 cards and 5 rounds', () => {
    expect(game).toMatchObject({ type: 'find_object', itemType: 'shape', choices: 3, rounds: 5 });
  });

  it.each(LEARNED_SETS.map((l) => [l.length, l]))('%i shapes learned, 500 games: every question has exactly one fair answer', (_n, learned) => {
    for (const seed of SEEDS) {
      const rounds = generateFindObjectRounds(game, new Set(learned), createSeededRandom(seed));
      expect(rounds).toHaveLength(game.rounds);
      rounds.forEach(({ target, choices, objects }, i) => {
        const ids = choices.map((c) => c.id);
        expect(new Set(ids).size).toBe(game.choices);
        expect(ids.filter((id) => id === target.id)).toHaveLength(1);
        if (i > 0) expect(target.id).not.toBe(rounds[i - 1]!.target.id);
        // One object per card, from the card's own shape; the answer's from the asked shape.
        expect(Object.keys(objects!).sort()).toEqual([...ids].sort());
        for (const c of choices) {
          const object = objects![c.id]!;
          expect((c as ShapeItem).examples).toContain(object);
          if (c.id === target.id) continue;
          expect(isFairDistractor(target as ShapeItem, c as ShapeItem)).toBe(true);
          expect(ALSO_LOOKS_LIKE[object.id] ?? []).not.toContain(target.id);
        }
      });
    }
  });

  it('asks only learned shapes once 3 are learned, and the first ones before that', () => {
    const asked = (learned: string[]) =>
      new Set(SEEDS.flatMap((seed) => generateFindObjectRounds(game, new Set(learned), createSeededRandom(seed)).map((r) => r.target.id)));
    expect(asked(LEARNED_SETS[2]!)).toEqual(new Set(LEARNED_SETS[2]));
    expect(asked([])).toEqual(new Set(['shape-tron', 'shape-vuong', 'shape-tam-giac']));
  });

  it('every shape can be asked, with each of its objects as the answer', () => {
    const answers = new Set(
      SEEDS.flatMap((seed) =>
        generateFindObjectRounds(game, new Set(LEARNED_SETS[3]), createSeededRandom(seed)).map((r) => r.objects![r.target.id]!.id),
      ),
    );
    expect(answers).toEqual(new Set(getShapes().flatMap((s) => s.examples.map((e) => e.id))));
  });

  it('look-alikes are unfair in both directions, even where the content lists them one way', () => {
    expect(shape('shape-luc-giac').confusableWith).toContain('shape-tron');
    expect(shape('shape-tron').confusableWith).not.toContain('shape-luc-giac');
    expect(isFairDistractor(shape('shape-tron'), shape('shape-luc-giac'))).toBe(false);
    expect(isFairDistractor(shape('shape-luc-giac'), shape('shape-tron'))).toBe(false);
    expect(isFairDistractor(shape('shape-tron'), shape('shape-tron'))).toBe(false);
    expect(isFairDistractor(shape('shape-tron'), shape('shape-vuong'))).toBe(true);
  });

  it('the house (a pentagon with a triangle roof and square walls) is never a wrong card for those', () => {
    expect(ALSO_LOOKS_LIKE['ngoi-nha']).toEqual(['shape-tam-giac', 'shape-vuong', 'shape-chu-nhat']);
    expect(shape('shape-ngu-giac').examples.map((e) => e.id)).toContain('ngoi-nha');
  });

  it('the bucket (a trapezoid with an ellipse rim) is never a wrong card for the ellipse', () => {
    expect(ALSO_LOOKS_LIKE['cai-xo']).toEqual(['shape-elip']);
    expect(isFairDistractor(shape('shape-elip'), shape('shape-thang'))).toBe(true); // only the object is left out
  });

  it('same seed → same game, another seed → another game', () => {
    const make = (seed: number) =>
      generateFindObjectRounds(game, new Set(LEARNED_SETS[3]), createSeededRandom(seed)).map((r) =>
        r.choices.map((c) => r.objects![c.id]!.id),
      );
    expect(make(5)).toEqual(make(5));
    expect(make(5)).not.toEqual(make(6));
  });

  it('a picked card is recorded as a shape id, so confusions need no object ids', () => {
    const [round] = generateFindObjectRounds(game, new Set(), createSeededRandom(1));
    expect(round!.choices.every((c) => c.id.startsWith('shape-'))).toBe(true);
  });
});
