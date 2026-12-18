/**
 * White card with the trace canvas + start dot. The board size is measured when a round
 * starts and kept until the next one, so rotating the iPad never rescales a glyph mid-trace.
 */
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, sizes, solidShadow, spacing } from '@/design-system/tokens';

import { StartDotOverlay } from './start-dot-overlay';
import type { TraceLessonView } from './trace-lesson-session';
import type { TraceInput } from './trace-types';
import { TracingCanvasHost } from './tracing-canvas-host';

const MAX_HEIGHT_RATIO = 0.55;
const CARD_PADDING = spacing.xs;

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

  const { strokes, strokeIndex, progress, resumePoint, showHint } = view;
  const current = strokes[strokeIndex];
  // A dot is tapped on its centre; a stroke starts (or goes on) at the evaluator's point.
  const dotAt = current?.kind === 'dot' ? (current.center ?? current.start) : resumePoint;
  return (
    <View style={styles.card}>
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
    </View>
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
