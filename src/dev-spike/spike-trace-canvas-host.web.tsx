/**
 * SPIKE ONLY. Web host: loads CanvasKit wasm from `/canvaskit.wasm` (public/) and only
 * then imports the Skia canvas module. Rendered after mount so static export (Node)
 * never touches Skia.
 */
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import type { SpikeTraceCanvasProps } from './spike-trace-canvas';

const skiaOpts = { locateFile: (file: string) => `/${file}` };

export function SpikeTraceCanvasHost(props: SpikeTraceCanvasProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const fallback = <Text>Đang tải bảng tô…</Text>;
  if (!mounted) return fallback;
  return (
    <WithSkiaWeb
      opts={skiaOpts}
      getComponent={() => import('./spike-trace-canvas')}
      componentProps={props}
      fallback={fallback}
    />
  );
}
