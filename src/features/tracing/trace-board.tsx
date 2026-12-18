/**
 * White card with the trace canvas + start dot. The board size is measured when a round
 * starts and kept until the next one, so rotating the iPad never rescales a glyph mid-trace.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { colors, radius, sizes, solidShadow, spacing } from '@/design-system/tokens';

import { StartDotOverlay } from './start-dot-overlay';
import type { TraceLessonView } from './trace-lesson-session';
import type { TraceInput } from './trace-types';
import { TracingCanvasHost } from './tracing-canvas-host';

const MAX_HEIGHT_RATIO = 0.55;
const CARD_PADDING = spacing.xs;
/** The finished glyph's "ta-da": the card pops a little while the praise plays. */
const DONE_BOUNCE_SCALE = 1.08;
const BOUNCE_UP_MS = 140;
const BOUNCE_DOWN_MS = 260;

/**
 * Card scale that pops once each time a round is finished, in fixed time (400 ms) so it is
 * back to 1 well before the next round (≥ 900 ms). It MUST be 1 while tracing: on the web
 * gesture-handler reads touches through the scaled box, so a scaled card shifts the finger
 * off the path. Hence also the hard reset as soon as a round is not done.
 */
function useRoundDoneBounce(roundDone: boolean) {
  const scale = useSharedValue(1);
  useEffect(() => {
    cancelAnimation(scale);
    if (!roundDone) {
      scale.set(1);
      return;
    }
    scale.set(
      withSequence(withTiming(DONE_BOUNCE_SCALE, { duration: BOUNCE_UP_MS }), withTiming(1, { duration: BOUNCE_DOWN_MS })),
    );
  }, [roundDone, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
}

function boardSize(windowWidth: number, windowHeight: number): number {
  const column = Math.min(windowWidth - spacing.lg * 2, sizes.contentMaxWidth);
  return Math.floor(Math.min(column - CARD_PADDING * 2, windowHeight * MAX_HEIGHT_RATIO));
}

export interface TraceBoardProps {
  view: TraceLessonView;
  input: TraceInput;
  /** Writing lines behind letters and numbers; none behind a shape. */
  showGuides: boolean;
}

export function TraceBoard({ view, input, showGuides }: TraceBoardProps) {
  const { width, height } = useWindowDimensions();
  const [locked, setLocked] = useState(() => ({ round: view.round, size: boardSize(width, height) }));
  if (locked.round !== view.round) setLocked({ round: view.round, size: boardSize(width, height) });
  const bounceStyle = useRoundDoneBounce(view.roundDone);

  const { strokes, strokeIndex, progress, resumePoint, showHint } = view;
  const current = strokes[strokeIndex];
  // A dot is tapped on its centre; a stroke starts (or goes on) at the evaluator's point.
  const dotAt = current?.kind === 'dot' ? (current.center ?? current.start) : resumePoint;
  return (
    <Animated.View style={[styles.card, bounceStyle]}>
      <View style={{ width: locked.size, height: locked.size }}>
        <TracingCanvasHost
          size={locked.size}
          strokes={strokes}
          strokeIndex={strokeIndex}
          progress={progress}
          showGuides={showGuides}
          showHint={showHint}
          input={input}
        />
        {current && dotAt ? <StartDotOverlay stroke={current} at={dotAt} size={locked.size} /> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    padding: CARD_PADDING,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
});
