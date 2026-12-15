import { getChoiceGames, getGame, getLetters, getNumbers } from '@/content/content-loader';
import type { ChoiceGame, CountChooseGame, ListenChooseGame } from '@/content/content-types';
import { createSeededRandom } from '@/features/tracing/seeded-random';

import type { GameRound } from './game-types';
import { generateCountChooseRounds, generateListenChooseRounds, generateRounds } from './question-generator';

const letterGame = getGame('game-listen-choose-letter') as ListenChooseGame;
const countGame = getGame('game-count-choose') as CountChooseGame;
const SEEDS = Array.from({ length: 100 }, (_, i) => i);
const ids = (rounds: GameRound[]) => rounds.map((r) => [r.target.id, ...r.choices.map((c) => c.id)]);

function expectValidRounds(game: ChoiceGame, rounds: GameRound[]) {
  expect(rounds).toHaveLength(game.rounds);
  rounds.forEach((r, i) => {
    const choiceIds = r.choices.map((c) => c.id);
    expect(choiceIds).toContain(r.target.id);
    expect(choiceIds).toHaveLength(game.choices);
    expect(new Set(choiceIds).size).toBe(game.choices);
    expect(r.choices.every((c) => c.type === game.itemType)).toBe(true);
    if (i > 0) expect(r.target.id).not.toBe(rounds[i - 1]!.target.id);
  });
}

describe('question generator', () => {
  it('all games, all amounts learned: full valid rounds, no target twice in a row', () => {
    const all = [...getLetters(), ...getNumbers()].map((i) => i.id);
    for (const game of getChoiceGames()) {
      for (const learned of [[], ['letter-m', 'number-7'], all]) {
        for (const seed of SEEDS) expectValidRounds(game, generateRounds(game, new Set(learned), createSeededRandom(seed)));
      }
    }
  });

  it('same seed → same game, another seed → another game', () => {
    const make = (seed: number) => ids(generateListenChooseRounds(letterGame, new Set(), createSeededRandom(seed)));
    expect(make(5)).toEqual(make(5));
    expect(make(5)).not.toEqual(make(6));
    const count = (seed: number) => ids(generateCountChooseRounds(countGame, createSeededRandom(seed)));
    expect(count(5)).toEqual(count(5));
  });

  it('listen-choose asks only learned items once there are enough', () => {
    const learned = new Set(['letter-b', 'letter-m', 'letter-x']);
    for (const seed of SEEDS) {
      const rounds = generateListenChooseRounds(letterGame, learned, createSeededRandom(seed));
      expect(rounds.every((r) => learned.has(r.target.id))).toBe(true);
    }
  });

  it('a beginner does not get the same three cards every time', () => {
    for (const learned of [[], ['letter-a', 'letter-aw', 'letter-aa']]) {
      const cards = SEEDS.flatMap((seed) => generateListenChooseRounds(letterGame, new Set(learned), createSeededRandom(seed)))
        .flatMap((r) => r.choices.map((c) => c.id));
      expect(new Set(cards).size).toBe(9); // 8 candidates + the answer
    }
  });

  it('never offers two letters that sound the same as the one asked', () => {
    for (const pair of [['letter-s', 'letter-x'], ['letter-d', 'letter-r']]) {
      for (const seed of SEEDS) {
        const rounds = generateListenChooseRounds(letterGame, new Set([...pair, 'letter-m']), createSeededRandom(seed));
        expectValidRounds(letterGame, rounds);
        for (const { target, choices } of rounds.filter((r) => pair.includes(r.target.id))) {
          expect(choices.filter((c) => pair.includes(c.id))).toEqual([target]);
        }
      }
    }
  });

  it('count-choose stays in 1–10, always has pictures, and reaches every number', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      for (const { target, choices } of generateCountChooseRounds(countGame, createSeededRandom(seed))) {
        seen.add(target.id);
        expect(target.type === 'number' && target.countObject).toBeTruthy();
        expect(choices.map((c) => c.id)).not.toContain('number-0');
      }
    }
    expect(seen.size).toBe(10);
  });

  it('the right card shows up in every position', () => {
    const positions = SEEDS.map((seed) => {
      const round = generateCountChooseRounds(countGame, createSeededRandom(seed))[0]!;
      return round.choices.indexOf(round.target);
    });
    expect(new Set(positions)).toEqual(new Set([0, 1, 2]));
  });

  it('a one-item pool repeats its item instead of failing', () => {
    const one: CountChooseGame = { ...countGame, range: [4, 4] };
    expect(generateCountChooseRounds(one, createSeededRandom(1)).map((r) => r.target.id)).toEqual(Array(5).fill('number-4'));
  });
});
