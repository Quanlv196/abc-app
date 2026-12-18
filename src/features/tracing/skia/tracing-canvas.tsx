/**
 * Skia trace board: guide lines, ghost glyph, completed strokes, the part of the current
 * stroke kept after a lift (shapes), the live ink trail, the start arrow and the demo hand. Everything is drawn in trace-box units inside one scaled
 * group. MUST only be loaded through `tracing-canvas-host` (it imports Skia at top level).
 */
import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { getTracing } from '@/content/content-loader';
import type { GuideSetKey, TraceStroke } from '@/content/content-types';
import { colors } from '@/design-system/tokens';

import { boardGeometry, glyphScaleFor, type TraceInput } from '../trace-types';

import { buildStartArrow, buildStrokeShapes, type StrokeShape } from './glyph-paths';
import { GuideLines } from './guide-lines';
import { HAND_PATH, useHintHand } from './hint-hand-animation';
import { useTraceGesture } from './use-trace-gesture';

export interface TracingCanvasProps {
  size: number;
  strokes: readonly TraceStroke[];
  /** Strokes before this index are done; this one is being traced. */
  strokeIndex: number;
  /** 0–1 of the current stroke kept from before the finger was lifted (shapes). */
  progress: number;
  /** Writing lines (letters, numbers), also the glyph's drawing scale; null = none (shapes). */
  guides: GuideSetKey | null;
  showHint: boolean;
  input: TraceInput;
}

const { style } = getTracing();

function StrokeView({ shape, color, width }: { shape: StrokeShape; color: string; width: number }) {
  if (shape.kind === 'dot') return <Circle cx={shape.x} cy={shape.y} r={width * 0.6} color={color} />;
  return <Path path={shape.path} style="stroke" strokeWidth={width} strokeCap="round" strokeJoin="round" color={color} />;
}

export default function TracingCanvas({ size, strokes, strokeIndex, progress, guides, showHint, input }: TracingCanvasProps) {
  const { scale, offset } = boardGeometry(size);
  const k = glyphScaleFor(guides); // lower case: thinner strokes, smaller arrow and hand
  const guideWidth = style.guideStroke.width * k;
  const childWidth = style.childStroke.width * k;
  const current = strokes[strokeIndex];
  const shapes = useMemo(() => buildStrokeShapes(strokes), [strokes]);
  const arrow = useMemo(() => (current ? buildStartArrow(current, k) : null), [current, k]);
  const { gesture, ink } = useTraceGesture(size, input);
  const handTransform = useHintHand(current, showHint, progress, k);
  const currentShape = shapes[strokeIndex];

  const childColor = (i: number) => style.childStroke.colors[i % style.childStroke.colors.length]!;
  const canvasSize = { width: size, height: size };

  return (
    <GestureDetector gesture={gesture} touchAction="none">
      <View style={canvasSize}>
        <Canvas style={canvasSize}>
          <Group transform={[{ translateX: offset }, { translateY: offset }, { scale }]}>
            {guides ? <GuideLines set={guides} /> : null}
            {shapes.map((shape, i) => (
              <StrokeView key={i} shape={shape} color={style.guideStroke.color} width={guideWidth} />
            ))}
            {shapes.slice(0, strokeIndex).map((shape, i) => (
              <StrokeView key={i} shape={shape} color={childColor(i)} width={childWidth} />
            ))}
            {progress > 0 && currentShape?.kind === 'path' ? (
              <Path
                path={currentShape.path}
                end={progress}
                style="stroke"
                strokeWidth={childWidth}
                strokeCap="round"
                strokeJoin="round"
                color={childColor(strokeIndex)}
              />
            ) : null}
            {arrow && progress === 0 ? (
              <Path path={arrow} style="stroke" strokeWidth={1.6 * k} strokeCap="round" strokeJoin="round" color={style.arrow.color} />
            ) : null}
            <Path
              path={ink}
              style="stroke"
              strokeWidth={childWidth}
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
