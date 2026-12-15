/**
 * Web host — the app's ONLY Skia loader: fetches CanvasKit from `/canvaskit.wasm` (public/)
 * and only then imports the `skia/` subtree. Rendered after mount, so the static export
 * (Node) never touches Skia.
 */
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { View } from 'react-native';

import { useIsClient } from '@/lib/use-is-client';

import type { TracingCanvasProps } from './skia/tracing-canvas';

const skiaOpts = { locateFile: (file: string) => `/${file}` };

export function TracingCanvasHost(props: TracingCanvasProps) {
  const isClient = useIsClient();
  const placeholder = <View style={{ width: props.size, height: props.size }} />;
  if (!isClient) return placeholder;
  return (
    <WithSkiaWeb
      opts={skiaOpts}
      getComponent={() => import('./skia/tracing-canvas')}
      componentProps={props}
      fallback={placeholder}
    />
  );
}
