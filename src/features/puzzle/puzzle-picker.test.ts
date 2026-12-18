import { getPuzzles, getShapes } from '@/content/content-loader';
import { createSeededRandom } from '@/features/tracing/seeded-random';

import { pickPuzzle } from './puzzle-picker';

const puzzles = getPuzzles();
const allShapes = new Set(getShapes().map((s) => s.id));

function picks(learned: ReadonlySet<string>, lastId?: string): Set<string> {
  const rng = createSeededRandom(7);
  return new Set(Array.from({ length: 200 }, () => pickPuzzle(puzzles, learned, lastId, rng)!.id));
}

describe('puzzle picker', () => {
  it('with nothing learned: a level-1 picture', () => {
    expect(picks(new Set())).toEqual(new Set(['puzzle-ngoi-nha', 'puzzle-que-kem']));
  });

  it('only pictures made of learned shapes', () => {
    expect(picks(new Set(['shape-tam-giac', 'shape-vuong', 'shape-chu-nhat']))).toEqual(new Set(['puzzle-ngoi-nha']));
    expect(picks(new Set(['shape-tron', 'shape-tam-giac']))).toEqual(new Set(['puzzle-que-kem']));
  });

  it('learned shapes but no picture fully made of them: a level-1 picture', () => {
    expect(picks(new Set(['shape-tron']))).toEqual(new Set(['puzzle-ngoi-nha', 'puzzle-que-kem']));
  });

  it('every picture once all shapes are learned', () => {
    expect(picks(allShapes)).toEqual(new Set(puzzles.map((p) => p.id)));
  });

  it('not the picture just played, unless it is the only one', () => {
    expect(picks(allShapes, 'puzzle-o-to').has('puzzle-o-to')).toBe(false);
    expect(picks(new Set(), 'puzzle-ngoi-nha')).toEqual(new Set(['puzzle-que-kem']));
    expect(picks(new Set(['shape-tam-giac', 'shape-vuong', 'shape-chu-nhat']), 'puzzle-ngoi-nha')).toEqual(
      new Set(['puzzle-ngoi-nha']),
    );
  });
});
