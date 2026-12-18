/**
 * Builds all rounds of a game up front. Pure: same content + same random source → same
 * questions.
 */
import { getItemsOfType, getNumbers } from '@/content/content-loader';
import type { ChoiceGame, CountChooseGame, LearningItem, ListenChooseGame } from '@/content/content-types';

import { pickDistractors } from './distractor-picker';
import { generateFindObjectRounds } from './find-object-rounds';
import type { GameRound, Rng } from './game-types';
import { buildLearnedPool } from './learned-pool';
import { pickTargets } from './pick-round-targets';
import { shuffle } from './shuffle';

/**
 * Letters the Northern voice of the audio package reads (almost) alike. Two of them on
 * screen would make a "listen" question unfair: a right ear could still be marked wrong.
 */
const SAME_SOUND: readonly (readonly string[])[] = [
  ['letter-s', 'letter-x'],
  ['letter-d', 'letter-r'],
];

function soundsLike(a: LearningItem, b: LearningItem): boolean {
  return a.id !== b.id && SAME_SOUND.some((group) => group.includes(a.id) && group.includes(b.id));
}

export function generateListenChooseRounds(
  game: ListenChooseGame,
  learnedIds: ReadonlySet<string>,
  rng: Rng,
): GameRound[] {
  const allOfType = getItemsOfType(game.itemType);
  const pool = buildLearnedPool(allOfType, learnedIds, game.minPool);
  return pickTargets(pool, game.rounds, rng).map((target) => {
    const distinct = allOfType.filter((item) => !soundsLike(item, target));
    const wrong = pickDistractors({ answer: target, learnedIds, allOfType: distinct, count: game.choices - 1, rng });
    return { target, choices: shuffle([target, ...wrong], rng) };
  });
}

/** Counting needs no earlier lessons: every number in `range` can be asked or offered. */
export function generateCountChooseRounds(game: CountChooseGame, rng: Rng): GameRound[] {
  const [min, max] = game.range;
  const allOfType = getNumbers().filter((n) => n.countObject && n.value >= min && n.value <= max);
  const learnedIds = new Set(allOfType.map((n) => n.id));
  return pickTargets(allOfType, game.rounds, rng).map((target) => {
    const wrong = pickDistractors({ answer: target, learnedIds, allOfType, count: game.choices - 1, rng });
    return { target, choices: shuffle([target, ...wrong], rng) };
  });
}

export function generateRounds(game: ChoiceGame, learnedIds: ReadonlySet<string>, rng: Rng): GameRound[] {
  switch (game.type) {
    case 'listen_choose':
      return generateListenChooseRounds(game, learnedIds, rng);
    case 'count_choose':
      return generateCountChooseRounds(game, rng);
    case 'find_object':
      return generateFindObjectRounds(game, learnedIds, rng);
  }
}
