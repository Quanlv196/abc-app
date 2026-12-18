/**
 * Green numbered start dot of the current stroke, gently pulsing ("put your finger here"), at
 * `at`: the stroke's start, or where a paused shape outline goes on.
 * A plain RN view over the canvas (text needs no Skia font); never catches touches.
 */
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { getTracing } from '@/content/content-loader';
import type { Point, TraceStroke } from '@/content/content-types';
import { colors } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

import { boardGeometry } from './trace-types';

const PULSE = { scale: 1.18, durationMs: 650 };

interface StartDotOverlayProps {
  stroke: TraceStroke;
  at: Point;
  size: number;
  /** Shrinks the dot with the glyph (lower case, see `glyphScaleFor`). */
  glyphScale: number;
}

export function StartDotOverlay({ stroke, at, size, glyphScale }: StartDotOverlayProps) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(PULSE.scale, { duration: PULSE.durationMs }), -1, true));
  }, [pulse]);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.get() }] }));

  const { scale, offset } = boardGeometry(size);
  const { color, radius } = getTracing().style.startDot;
  const r = radius * glyphScale * scale;
  const [x, y] = at;
  const position = { left: offset + x * scale - r, top: offset + y * scale - r, width: r * 2, height: r * 2, borderRadius: r };

  return (
    <Animated.View style={[styles.dot, position, { backgroundColor: color }, animatedStyle]}>
      <AppText variant="counter" color={colors.white} style={{ fontSize: r * 1.15, lineHeight: r * 1.6 }}>
        {stroke.order}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
});
