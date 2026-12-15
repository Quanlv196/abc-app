/**
 * Native host of the trace canvas: Skia is a native module there, no wasm to load.
 */
import TracingCanvas, { type TracingCanvasProps } from './skia/tracing-canvas';

export function TracingCanvasHost(props: TracingCanvasProps) {
  return <TracingCanvas {...props} />;
}
