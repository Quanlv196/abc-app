/**
 * Answer card of the games (Figma "Answer card": white 100×124, solid shadow): a big glyph,
 * or a picture (`art`) with an optional `caption` under it (shapes, objects). Right pick:
 * green border + check, bounces. Wrong pick: yellow border, dimmed, wobbles a little; never
 * red. Silent press: the game answers each pick with its own sound.
 */
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { colors, radius, solidShadow } from '../tokens';
import { AppText } from '../typography';

import { AppIcon } from './app-icon';
import { PressScalePressable } from './press-scale-pressable';

export type AnswerCardState = 'idle' | 'correct' | 'wrong';

export interface AnswerCardProps {
  /** Big glyph ("ă", "3"); ignored when `art` is given. */
  label?: string;
  art?: ReactNode;
  /** Under `art`: up to 4 lines ("Quả / bóng / bầu / dục" on a 320 px phone). */
  caption?: string;
  accessibilityLabel: string;
  state: AnswerCardState;
  onPress: () => void;
}

const BORDER: Record<AnswerCardState, string> = { idle: colors.surface, correct: colors.green, wrong: colors.yellow };
const WOBBLE_PX = 6;
const WOBBLE_STEP_MS = 80;

export function AnswerCard({ label, art, caption, accessibilityLabel, state, onPress }: AnswerCardProps) {
  const shift = useSharedValue(0);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }, { scale: scale.get() }] }));

  useEffect(() => {
    if (state === 'correct') scale.set(withSequence(withTiming(1.12, { duration: 140 }), withSpring(1, { damping: 7 })));
    if (state === 'wrong') {
      const step = (x: number) => withTiming(x, { duration: WOBBLE_STEP_MS });
      shift.set(withSequence(step(-WOBBLE_PX), step(WOBBLE_PX), step(-WOBBLE_PX / 2), step(0)));
    }
  }, [state, scale, shift]);

  return (
    <Animated.View style={[styles.slot, animatedStyle]}>
      <PressScalePressable
        onPress={onPress}
        silent
        disabled={state !== 'idle'}
        accessibilityLabel={accessibilityLabel}
        style={[styles.card, { borderColor: BORDER[state] }, state === 'wrong' && styles.dimmed]}
      >
        {art ?? <AppText variant="hero">{label}</AppText>}
        {art && caption ? (
          <AppText variant="body" align="center" numberOfLines={4}>
            {caption}
          </AppText>
        ) : null}
        {state === 'correct' ? (
          <View style={styles.check}>
            <AppIcon name="check" size={20} color={colors.white} />
          </View>
        ) : null}
      </PressScalePressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, maxWidth: 140 },
  card: {
    flexGrow: 1, // a 1-line caption card as tall as its 2-line neighbour
    minHeight: 124,
    padding: 6,
    borderWidth: 5,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.5 },
  check: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
