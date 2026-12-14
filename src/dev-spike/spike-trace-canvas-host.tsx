/**
 * SPIKE ONLY. Native host: Skia is a native module in Expo Go, no wasm loading needed.
 */
import SpikeTraceCanvas, { type SpikeTraceCanvasProps } from './spike-trace-canvas';

export function SpikeTraceCanvasHost(props: SpikeTraceCanvasProps) {
  return <SpikeTraceCanvas {...props} />;
}
