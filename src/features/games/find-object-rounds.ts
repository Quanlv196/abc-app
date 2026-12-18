/**
 * Rounds of "Tìm đồ vật cùng hình" (pure): see a shape, pick the everyday object that has it.
 * Each card is an object of a DIFFERENT shape, so the shape id is the card id: the session
 * reducer and the confusion log ("shape-x|shape-y") need no object ids.
 * A wrong card must be plainly wrong. `examples_of_other_shapes` (the package's rule) is not
 * enough: look-alike shapes and objects that show several shapes are left out.
 */
import { getShapes } from '@/content/content-loader';
import type { FindObjectGame } from '@/content/content-types';
import type { ShapeExample, ShapeItem } from '@/content/shape-content-types';

import { pickDistractors } from './distractor-picker';
import type { GameRound, Rng } from './game-types';
import { buildLearnedPool } from './learned-pool';
import { pickTargets } from './pick-round-targets';
import { shuffle } from './shuffle';

const DEFAULT_MIN_POOL = 3;

/** Objects filed under one shape that plainly show others too (by object id → shape ids). */
export const ALSO_LOOKS_LIKE: Readonly<Record<string, readonly string[]>> = {
  'ngoi-nha': ['shape-tam-giac', 'shape-vuong', 'shape-chu-nhat'], // roof, walls, door
  'cai-xo': ['shape-elip'], // a trapezoid bucket whose rim is a clear ellipse
};

/** Not the asked shape, nor a look-alike of it in either direction (the content lists them one way). */
export function isFairDistractor(asked: ShapeItem, other: ShapeItem): boolean {
  return other.id !== asked.id && !asked.confusableWith.includes(other.id) && !other.confusableWith.includes(asked.id);
}

/** Objects of `other` that may be a wrong card when `asked` is the question. */
function fairObjects(asked: ShapeItem, other: ShapeItem): ShapeExample[] {
  if (!isFairDistractor(asked, other)) return [];
  return other.examples.filter((e) => !ALSO_LOOKS_LIKE[e.id]?.includes(asked.id));
}

const pickOne = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;

function buildRound(asked: ShapeItem, shapes: readonly ShapeItem[], game: FindObjectGame, learnedIds: ReadonlySet<string>, rng: Rng): GameRound {
  const objectsOf = new Map(shapes.map((s) => [s.id, s.id === asked.id ? s.examples : fairObjects(asked, s)]));
  const allowed = shapes.filter((s) => s.id === asked.id || objectsOf.get(s.id)!.length > 0);
  const wrong = pickDistractors({ answer: asked, learnedIds, allOfType: allowed, count: game.choices - 1, rng, strategy: 'random' });
  const choices = shuffle([asked, ...wrong], rng);
  const objects = Object.fromEntries(choices.map((c) => [c.id, pickOne(objectsOf.get(c.id)!, rng)]));
  return { target: asked, choices, objects };
}

export function generateFindObjectRounds(game: FindObjectGame, learnedIds: ReadonlySet<string>, rng: Rng): GameRound[] {
  const shapes = getShapes();
  const pool = buildLearnedPool(shapes, learnedIds, game.minPool ?? DEFAULT_MIN_POOL);
  return pickTargets(pool, game.rounds, rng).map((asked) => buildRound(asked, shapes, game, learnedIds, rng));
}
