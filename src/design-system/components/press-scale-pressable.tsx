/**
 * Base pressable for all child-facing controls: tap sfx + haptic + scale animation
 * (via usePressFeedback). The Pressable itself is animated and carries the style, so
 * the touch area is exactly the visible control.
 */
import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressFeedback } from '../use-press-feedback';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressScalePressableProps {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  disabled?: boolean;
  /** Skip the tap sfx (e.g. when the press itself starts a voice). */
  silent?: boolean;
  children: ReactNode;
}

export function PressScalePressable({ onPress, style, accessibilityLabel, disabled, silent, children }: PressScalePressableProps) {
  const { onPressIn, onPressOut, animatedStyle } = usePressFeedback({ silent });
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}
