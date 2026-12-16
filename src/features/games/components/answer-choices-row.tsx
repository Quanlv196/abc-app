/**
 * The row of answer cards for one round, with the state each card is in.
 */
import { StyleSheet, View } from 'react-native';

import type { LearningItem } from '@/content/content-types';
import { AnswerCard, type AnswerCardState } from '@/design-system/components/answer-card';
import { spacing } from '@/design-system/tokens';
import { itemLabel } from '@/features/learning-item/item-labels';

import type { GameState } from '../game-session-reducer';
import type { GameRound } from '../game-types';

export interface AnswerChoicesRowProps {
  round: GameRound;
  state: GameState;
  onPick: (id: string) => void;
}

/** For screen readers: a number is read as a word. */
function spokenLabel(item: LearningItem): string {
  if (item.type === 'shape') return item.name;
  return item.type === 'letter' ? `Chữ ${item.char}` : `Số ${item.word}`;
}

export function AnswerChoicesRow({ round, state, onPick }: AnswerChoicesRowProps) {
  const stateOf = (item: LearningItem): AnswerCardState => {
    if (state.wrongThisRound.includes(item.id)) return 'wrong';
    return state.answered && item.id === round.target.id ? 'correct' : 'idle';
  };
  return (
    <View style={styles.row}>
      {round.choices.map((item) => (
        // Keyed by round too: the same letter in the next round must start as a fresh card.
        <AnswerCard
          key={`${state.round}-${item.id}`}
          label={itemLabel(item)}
          accessibilityLabel={spokenLabel(item)}
          state={stateOf(item)}
          onPress={() => onPick(item.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
});
