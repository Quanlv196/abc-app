/**
 * State of one running game (pure). The first pick locks the round at once, so a second
 * fast tap is ignored: callers see that as the SAME state object coming back.
 */
import type { GameRound } from './game-types';

export interface GameState {
  /** Index into the rounds. */
  round: number;
  /** Picks are ignored: feedback is playing, or the round is over. */
  locked: boolean;
  /** The right card of this round was picked. */
  answered: boolean;
  /** Item ids picked wrongly this round (they stay dimmed). */
  wrongThisRound: readonly string[];
  /** Wrong picks over the whole game. */
  mistakes: number;
  done: boolean;
}

export type GameAction =
  | { type: 'pick'; id: string }
  /** Wrong-pick feedback is over: let the child try again. */
  | { type: 'unlock' }
  | { type: 'nextRound' };

export const INITIAL_GAME_STATE: GameState = {
  round: 0,
  locked: false,
  answered: false,
  wrongThisRound: [],
  mistakes: 0,
  done: false,
};

export function reduceGame(state: GameState, action: GameAction, rounds: readonly GameRound[]): GameState {
  if (state.done) return state;
  switch (action.type) {
    case 'pick': {
      const round = rounds[state.round];
      const offered = round?.choices.some((c) => c.id === action.id);
      if (!round || !offered || state.locked || state.wrongThisRound.includes(action.id)) return state;
      if (action.id === round.target.id) {
        return { ...state, locked: true, answered: true, done: state.round === rounds.length - 1 };
      }
      return {
        ...state,
        locked: true,
        wrongThisRound: [...state.wrongThisRound, action.id],
        mistakes: state.mistakes + 1,
      };
    }
    case 'unlock':
      return state.locked && !state.answered ? { ...state, locked: false } : state;
    case 'nextRound':
      if (!state.answered) return state;
      return { ...state, round: state.round + 1, locked: false, answered: false, wrongThisRound: [] };
  }
}
