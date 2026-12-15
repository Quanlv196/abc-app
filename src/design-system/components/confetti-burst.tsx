/**
 * Confetti picture that pops open once behind the content (screens 09 and 13) and stays.
 * Put it FIRST in a relative container; it is centred there and never takes touches.
 */
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { ContentImage } from './content-image';

export function ConfettiBurst({ path, size }: { path: string; size: number }) {
  const burst = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, burst.get() * 2),
    transform: [{ scale: 0.3 + 0.7 * burst.get() }],
  }));

  useEffect(() => {
    burst.set(withSpring(1, { damping: 11, stiffness: 90 }));
  }, [burst]);

  return (
    <Animated.View style={[styles.layer, animatedStyle]}>
      <ContentImage path={path} size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
});
