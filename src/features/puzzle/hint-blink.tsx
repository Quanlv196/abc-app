/**
 * Blinks its children a few times while `active` ("Gợi ý": the slot and the piece for it).
 * A new `token` blinks again, even if the hint points at the same place.
 */
import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

const HALF_BLINK_MS = 220;
const BLINKS = 4;

export interface HintBlinkProps {
  active: boolean;
  token: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function HintBlink({ active, token, style, children }: HintBlinkProps) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    cancelAnimation(opacity);
    opacity.set(1);
    if (!active) return;
    const blink = withSequence(withTiming(0.2, { duration: HALF_BLINK_MS }), withTiming(1, { duration: HALF_BLINK_MS }));
    opacity.set(withRepeat(blink, BLINKS));
  }, [active, token, opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
