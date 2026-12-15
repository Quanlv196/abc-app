/**
 * Answer box + number pad of the parent gate (Figma 10 `8:243`): keys 96×64, rows
 * 1–9 / Xóa 0 OK. No text field: the iPad keyboard would cover the question.
 */
import { StyleSheet, View } from 'react-native';

import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

import { MAX_ANSWER_DIGITS } from './math-challenge-generator';

const CLEAR = 'Xóa';
const SUBMIT = 'OK';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', CLEAR, '0', SUBMIT];

export interface AnswerInputPadProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
}

export function AnswerInputPad({ value, onChange, onSubmit, disabled }: AnswerInputPadProps) {
  const press = (key: string) => {
    if (key === SUBMIT) onSubmit();
    else if (key === CLEAR) onChange('');
    else if (value.length < MAX_ANSWER_DIGITS) onChange(value + key);
  };
  return (
    <View style={[styles.wrap, disabled && styles.disabled]}>
      <View style={styles.answer} accessibilityLabel={`Câu trả lời: ${value || 'trống'}`}>
        <AppText variant="title">{value || ' '}</AppText>
      </View>
      <View style={styles.pad}>
        {KEYS.map((key) => (
          <PressScalePressable
            key={key}
            onPress={() => press(key)}
            disabled={disabled}
            accessibilityLabel={key}
            style={[styles.key, key === SUBMIT && styles.submit]}
          >
            <AppText variant={key === CLEAR ? 'counter' : 'button'} color={key === SUBMIT ? colors.white : colors.textPrimary}>
              {key}
            </AppText>
          </PressScalePressable>
        ))}
      </View>
    </View>
  );
}

const KEY_WIDTH = 96;
const GAP = spacing.sm;

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.lg },
  disabled: { opacity: 0.4 },
  answer: {
    width: 160,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.letterTile,
    borderWidth: 3,
    borderColor: colors.blue,
    backgroundColor: colors.surface,
  },
  pad: { width: KEY_WIDTH * 3 + GAP * 2, flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  key: {
    width: KEY_WIDTH,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.letterTile,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
  submit: { backgroundColor: colors.green, boxShadow: solidShadow(4, colors.greenShadow) },
});
