/**
 * Skia trace board: guide lines, ghost glyph, completed strokes, the live ink trail, the
 * start arrow and the demo hand. Everything is drawn in trace-box units inside one scaled
 * group. MUST only be loaded through `tracing-canvas-host` (it imports Skia at top level).
 */
import { Canvas, Circle, DashPathEffect, Group, Line, Path, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { getTracing } from '@/content/content-loader';
import type { TraceStroke } from '@/content/content-types';
import { colors } from '@/design-system/tokens';

import { boardGeometry, TRACE_BOX, type TraceInput } from '../trace-types';

import { buildStartArrow, buildStrokeShapes, type StrokeShape } from './glyph-paths';
import { HAND_PATH, useHintHand } from './hint-hand-animation';
import { useTraceGesture } from './use-trace-gesture';

export interface TracingCanvasProps {
  size: number;
  strokes: readonly TraceStroke[];
  /** Strokes before this index are done; this one is being traced. */
  strokeIndex: number;
  showHint: boolean;
  input: TraceInput;
}

const { guides, style } = getTracing();
const DASHED_GUIDES = [guides.top, guides.mid, guides.bottom];

function StrokeView({ shape, color, width }: { shape: StrokeShape; color: string; width: number }) {
  if (shape.kind === 'dot') return <Circle cx={shape.x} cy={shape.y} r={width * 0.6} color={color} />;
  return <Path path={shape.path} style="stroke" strokeWidth={width} strokeCap="round" strokeJoin="round" color={color} />;
}

export default function TracingCanvas({ size, strokes, strokeIndex, showHint, input }: TracingCanvasProps) {
  const { scale, offset } = boardGeometry(size);
  const current = strokes[strokeIndex];
  const shapes = useMemo(() => buildStrokeShapes(strokes), [strokes]);
  const arrow = useMemo(() => (current ? buildStartArrow(current) : null), [current]);
  const { gesture, ink } = useTraceGesture(size, input);
  const handTransform = useHintHand(current, showHint);

  const childColor = (i: number) => style.childStroke.colors[i % style.childStroke.colors.length]!;
  const canvasSize = { width: size, height: size };

  return (
    <GestureDetector gesture={gesture} touchAction="none">
      <View style={canvasSize}>
        <Canvas style={canvasSize}>
          <Group transform={[{ translateX: offset }, { translateY: offset }, { scale }]}>
            {DASHED_GUIDES.map((y) => (
              <Line key={y} p1={vec(0, y)} p2={vec(TRACE_BOX, y)} color={style.guideLines.color} strokeWidth={0.5}>
                <DashPathEffect intervals={style.guideLines.dash} />
              </Line>
            ))}
            <Line p1={vec(0, guides.base)} p2={vec(TRACE_BOX, guides.base)} color={style.guideLines.color} strokeWidth={0.7} />
            {shapes.map((shape, i) => (
              <StrokeView key={i} shape={shape} color={style.guideStroke.color} width={style.guideStroke.width} />
            ))}
            {shapes.slice(0, strokeIndex).map((shape, i) => (
              <StrokeView key={i} shape={shape} color={childColor(i)} width={style.childStroke.width} />
            ))}
            {arrow ? (
              <Path path={arrow} style="stroke" strokeWidth={1.6} strokeCap="round" strokeJoin="round" color={style.arrow.color} />
            ) : null}
            <Path
              path={ink}
              style="stroke"
              strokeWidth={style.childStroke.width}
              strokeCap="round"
              strokeJoin="round"
              color={childColor(strokeIndex)}
            />
            {showHint ? (
              <Group transform={handTransform}>
                <Path path={HAND_PATH} color={colors.white} />
                <Path path={HAND_PATH} style="stroke" strokeWidth={0.9} strokeJoin="round" color={colors.textPrimary} />
              </Group>
            ) : null}
          </Group>
        </Canvas>
      </View>
    </GestureDetector>
  );
}
