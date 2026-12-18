import { getGame } from '@/content/content-loader';
import { createSeededRandom } from '@/features/tracing/seeded-random';

import { INITIAL_GAME_STATE, reduceGame, type GameAction, type GameState } from './game-session-reducer';
import { generateRounds } from './question-generator';

const game = getGame('game-listen-choose-letter');
if (game?.type !== 'listen_choose') throw new Error('game-listen-choose-letter missing');
const rounds = generateRounds(game, new Set(), createSeededRandom(1));
const run = (actions: GameAction[], from: GameState = INITIAL_GAME_STATE) =>
  actions.reduce((s, a) => reduceGame(s, a, rounds), from);
const right = (round: number): GameAction => ({ type: 'pick', id: rounds[round]!.target.id });
const wrongIds = (round: number) => rounds[round]!.choices.filter((c) => c !== rounds[round]!.target).map((c) => c.id);
const wrong = (round: number, n = 0): GameAction => ({ type: 'pick', id: wrongIds(round)[n]! });
const unlock: GameAction = { type: 'unlock' };
const nextRound: GameAction = { type: 'nextRound' };

describe('reduceGame', () => {
  it('wrong pick: counts a mistake, locks, and can be retried after unlock', () => {
    const state = run([wrong(0)]);
    expect(state).toMatchObject({ locked: true, answered: false, mistakes: 1, wrongThisRound: [wrongIds(0)[0]] });
    expect(run([unlock, right(0)], state)).toMatchObject({ answered: true, mistakes: 1, round: 0 });
  });

  it('two fast taps count once: picks while locked return the same state', () => {
    const state = run([wrong(0)]);
    expect(run([wrong(0, 1)], state)).toBe(state);
    expect(run([right(0)], state)).toBe(state);
    const answered = run([right(0)]);
    expect(run([right(0)], answered)).toBe(answered);
    expect(run([wrong(0)], answered)).toBe(answered);
  });

  it('a card already picked wrongly, or not on screen, is ignored', () => {
    const state = run([wrong(0), unlock]);
    expect(run([wrong(0)], state)).toBe(state);
    expect(run([{ type: 'pick', id: 'letter-nope' }], state)).toBe(state);
  });

  it('a late unlock does not reopen an answered round', () => {
    const state = run([right(0)]);
    expect(run([unlock], state)).toBe(state);
  });

  it('nextRound needs an answer, then starts clean and keeps the mistakes', () => {
    expect(run([nextRound])).toBe(INITIAL_GAME_STATE);
    const state = run([wrong(0), unlock, right(0), nextRound]);
    expect(state).toEqual({ round: 1, locked: false, answered: false, wrongThisRound: [], mistakes: 1, done: false });
    expect(run([nextRound], state)).toBe(state);
  });

  it('the last right answer ends the game; everything after is ignored', () => {
    const toLast = rounds.slice(0, -1).flatMap((_, i) => [right(i), nextRound]);
    const last = rounds.length - 1;
    expect(run(toLast)).toMatchObject({ round: last, done: false });
    const done = run([...toLast, right(last)]);
    expect(done).toMatchObject({ done: true, answered: true, mistakes: 0 });
    for (const action of [right(last), wrong(last), unlock, nextRound]) expect(run([action], done)).toBe(done);
  });
});
