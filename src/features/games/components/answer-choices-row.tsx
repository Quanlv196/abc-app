/**
 * The row of answer cards for one round, with the state each card is in. Letters and numbers
 * show their glyph, shapes their picture (no name: the child must listen), and in "Tìm đồ
 * vật" each card shows its object with the object's name.
 */
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { LearningItem } from '@/content/content-types';
import { AnswerCard, type AnswerCardProps, type AnswerCardState } from '@/design-system/components/answer-card';
import { ContentImage } from '@/design-system/components/content-image';
import { sizes, spacing } from '@/design-system/tokens';
import { itemLabel, sentenceCase } from '@/features/learning-item/item-labels';

import type { GameState } from '../game-session-reducer';
import type { GameRound } from '../game-types';

const MAX_ART = 88;
/** Card insets around the picture: border 5 + padding 6, on each side. */
const CARD_INSET = 22;
const MAX_CARD = 140;

/** Picture size that fits a card of a 3-card row on this screen (≈ 71 px on a 360 dp phone). */
function artSizeFor(windowWidth: number): number {
  const column = Math.min(windowWidth - spacing.lg * 2, sizes.contentMaxWidth);
  const card = Math.min(MAX_CARD, (column - spacing.md * 2) / 3);
  return Math.floor(Math.min(MAX_ART, card - CARD_INSET));
}

export interface AnswerChoicesRowProps {
  round: GameRound;
  state: GameState;
  onPick: (id: string) => void;
}

type CardContent = Pick<AnswerCardProps, 'label' | 'art' | 'caption' | 'accessibilityLabel'>;

/** What a card shows; for screen readers a number is read as a word. */
function cardContent(item: LearningItem, round: GameRound, artSize: number): CardContent {
  const object = round.objects?.[item.id];
  if (object) {
    const caption = sentenceCase(object.word);
    return { art: <ContentImage path={object.image.png} size={artSize} />, caption, accessibilityLabel: caption };
  }
  switch (item.type) {
    case 'shape':
      return { art: <ContentImage path={item.image.png} size={artSize} />, accessibilityLabel: item.name };
    case 'letter':
      return { label: itemLabel(item), accessibilityLabel: `Chữ ${item.char}` };
    case 'number':
      return { label: itemLabel(item), accessibilityLabel: `Số ${item.word}` };
  }
}

export function AnswerChoicesRow({ round, state, onPick }: AnswerChoicesRowProps) {
  const artSize = artSizeFor(useWindowDimensions().width);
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
          {...cardContent(item, round, artSize)}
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
