/**
 * Which picture "Ghép hình" shows (pure): a random one among those made only of shapes the
 * child has learned, else a level-1 one. Never the one just played, unless it is the only one.
 */
import type { Puzzle } from '@/content/shape-content-types';
import type { Rng } from '@/features/games/game-types';

export function pickPuzzle(
  puzzles: readonly Puzzle[],
  learnedIds: ReadonlySet<string>,
  lastId: string | undefined,
  rng: Rng,
): Puzzle | undefined {
  const learned = puzzles.filter((p) => p.pieces.every((piece) => learnedIds.has(piece.shape)));
  const pool = learned.length > 0 ? learned : puzzles.filter((p) => p.level === 1);
  const fresh = pool.filter((p) => p.id !== lastId);
  const choices = fresh.length > 0 ? fresh : pool;
  return choices[Math.floor(rng() * choices.length)];
}
