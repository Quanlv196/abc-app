/**
 * Press feedback for every child-facing button: tap sfx + light haptic (native only)
 * + scale-down animation. Returns Pressable handlers and an animated style.
 */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { playTapSfx } from '@/features/feedback/feedback-player';

const PRESSED_SCALE = 0.94;
const SPRING = { damping: 14, stiffness: 320 };

export function usePressFeedback({ silent = false }: { silent?: boolean } = {}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const onPressIn = () => {
    scale.set(withSpring(PRESSED_SCALE, SPRING));
    if (!silent) playTapSfx();
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  };
  const onPressOut = () => {
    scale.set(withSpring(1, SPRING));
  };

  return { onPressIn, onPressOut, animatedStyle };
}
