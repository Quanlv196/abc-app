/**
 * SPIKE ONLY. Skia canvas: faint "c" glyph + start dot + guide lines, and a single-finger
 * Pan that draws an ink trail. Ink lives in a Reanimated shared value (no React re-render
 * per touch move) so smoothness reflects what P2 will ship.
 * MUST only be loaded lazily (via spike-trace-canvas-host) — it imports Skia at top level.
 */
import { Canvas, Circle, Group, Line, Path, Skia, vec } from '@shopify/react-native-skia';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';

import { diag } from '@/features/diagnostics/diag-log';

import { SPIKE_BOX, SPIKE_GUIDES, SPIKE_STROKE_C } from './spike-letter-c-stroke';

export type SpikeTraceCanvasProps = { size: number };

export default function SpikeTraceCanvas({ size }: SpikeTraceCanvasProps) {
  const scale = size / SPIKE_BOX;
  const glyph = useMemo(() => Skia.Path.MakeFromSVGString(SPIKE_STROKE_C.d), []);
  const builder = useRef(Skia.PathBuilder.Make());
  const ink = useSharedValue(Skia.Path.Make());
  const stats = useRef({ count: 0, firstAt: 0, lastAt: 0 });
  const [summary, setSummary] = useState('chưa tô');

  const pan = usePanGesture({
    maxPointers: 1,
    minDistance: 0,
    runOnJS: true,
    onBegin: (e) => {
      builder.current.moveTo(e.x, e.y);
      ink.value = builder.current.build();
      stats.current = { count: 0, firstAt: Date.now(), lastAt: Date.now() };
    },
    onUpdate: (e) => {
      builder.current.lineTo(e.x, e.y);
      ink.value = builder.current.build();
      stats.current.count += 1;
      stats.current.lastAt = Date.now();
    },
    onFinalize: (e) => {
      const { count, firstAt, lastAt } = stats.current;
      const avg = count > 1 ? ((lastAt - firstAt) / (count - 1)).toFixed(1) : '-';
      const text = `${count} events, avg ${avg}ms${e.canceled ? ' (canceled)' : ''}`;
      setSummary(text);
      diag('trace stroke', text);
    },
  });

  const clear = () => {
    builder.current.reset();
    ink.value = Skia.Path.Make();
    setSummary('đã xóa');
  };

  const [sx, sy] = SPIKE_STROKE_C.start;
  return (
    <View style={styles.wrap}>
      <GestureDetector gesture={pan}>
        <View style={{ width: size, height: size }}>
          <Canvas style={{ width: size, height: size }}>
            <Group transform={[{ scale }]}>
              {Object.values(SPIKE_GUIDES).map((y) => (
                <Line key={y} p1={vec(0, y)} p2={vec(SPIKE_BOX, y)} color="#d9cbb8" strokeWidth={0.4} />
              ))}
              {glyph && <Path path={glyph} style="stroke" strokeWidth={9} strokeCap="round" color="#e8dccb" />}
              <Circle cx={sx} cy={sy} r={SPIKE_STROKE_C.startRadius / 2} color="#4caf50" />
            </Group>
            <Path path={ink} style="stroke" strokeWidth={8 * scale} strokeCap="round" strokeJoin="round" color="#ff6f3d" />
          </Canvas>
        </View>
      </GestureDetector>
      <View style={styles.row}>
        <Text style={styles.summary}>{summary}</Text>
        <Pressable onPress={clear} style={styles.clear}><Text style={styles.clearText}>Xóa</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  summary: { fontSize: 13, color: '#555' },
  clear: { minHeight: 48, paddingHorizontal: 20, justifyContent: 'center', borderRadius: 999, backgroundColor: '#eee' },
  clearText: { fontSize: 16, fontWeight: '700' },
});
