/**
 * Builds all rounds of a game up front. Pure: same content + same random source → same
 * questions.
 */
import { getLetters, getNumbers } from '@/content/content-loader';
import type { ChoiceGame, CountChooseGame, LearningItem, ListenChooseGame } from '@/content/content-types';

import { pickDistractors } from './distractor-picker';
import type { GameRound, Rng } from './game-types';
import { buildLearnedPool } from './learned-pool';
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

/** Random targets; the same one never comes twice in a row (unless it is the only one). */
function pickTargets(pool: readonly LearningItem[], rounds: number, rng: Rng): LearningItem[] {
  const targets: LearningItem[] = [];
  for (let i = 0; i < rounds; i++) {
    const options = pool.length > 1 ? pool.filter((item) => item !== targets[i - 1]) : pool;
    const target = options[Math.floor(rng() * options.length)];
    if (target) targets.push(target);
  }
  return targets;
}

export function generateListenChooseRounds(
  game: ListenChooseGame,
  learnedIds: ReadonlySet<string>,
  rng: Rng,
): GameRound[] {
  const allOfType: readonly LearningItem[] = game.itemType === 'letter' ? getLetters() : getNumbers();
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
  return game.type === 'listen_choose'
    ? generateListenChooseRounds(game, learnedIds, rng)
    : generateCountChooseRounds(game, rng);
}
