/**
 * Finger → trace input + ink trail.
 *  - Manual gesture that follows ONE finger (see primary-pointer.ts).
 *  - `runOnJS: true`: evaluator and ink both run on the JS thread, so clearing the ink can
 *    never race with appending to it (no ghost trail). The web has no UI thread anyway.
 *  - Ink is drawn only while the evaluator is tracing, in a shared value — no React
 *    render per move. Coordinates are trace-box units, so a resize never distorts it.
 */
import { Skia, type SkPath } from '@shopify/react-native-skia';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { GestureStateManager, useManualGesture, type GestureTouchEvent } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';

import type { Point } from '@/content/content-types';

import { createPrimaryPointer } from '../primary-pointer';
import { boardGeometry, type TraceInput } from '../trace-types';

/** Skip finger moves shorter than this (trace-box units). */
const MIN_MOVE = 1;

export function useTraceGesture(size: number, input: TraceInput) {
  const { scale, offset } = boardGeometry(size);
  const [pointer] = useState(createPrimaryPointer);
  const [builder] = useState(() => Skia.PathBuilder.Make());
  const ink = useSharedValue(Skia.Path.Make());
  const lastPoint = useRef<Point | null>(null);
  const hasInk = useRef(false);

  const toBox = (touch: { x: number; y: number }): Point => [(touch.x - offset) / scale, (touch.y - offset) / scale];

  /** Web paths live in CanvasKit's heap, which is not garbage collected: free the old one. */
  const showInk = (path: SkPath) => {
    const previous = ink.get();
    ink.set(path);
    // Native paths are collected with their JS object, and the UI thread may still read them.
    if (Platform.OS === 'web') previous.dispose();
  };

  const clearInk = () => {
    builder.reset();
    showInk(Skia.Path.Make());
    hasInk.current = false;
  };

  const startInk = ([x, y]: Point) => {
    builder.reset();
    builder.moveTo(x, y).lineTo(x, y); // zero-length line + round cap = a visible dot
    showInk(builder.build());
    hasInk.current = true;
  };

  const drop = () => {
    if (!pointer.releaseAny()) return;
    input.cancel();
    clearInk();
  };

  const gesture = useManualGesture({
    runOnJS: true,
    shouldCancelWhenOutside: false,

    onTouchesDown: (e: GestureTouchEvent) => {
      // Native: claims the touch from the parent ScrollView. On the web it is too early to
      // have an effect there; `touchAction="none"` on the detector does that job.
      GestureStateManager.activate(e.handlerTag);
      const touch = e.changedTouches[0];
      if (!touch) return;
      const p = toBox(touch);
      if (!pointer.accept(touch.id, input.canTakeOver(p))) return;
      lastPoint.current = p;
      input.down(p, Date.now());
      if (input.isTracing()) startInk(p);
      else clearInk();
    },

    onTouchesMove: (e: GestureTouchEvent) => {
      const touch = e.changedTouches.find((t) => pointer.isPrimary(t.id));
      if (!touch) return;
      const p = toBox(touch);
      const last = lastPoint.current;
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < MIN_MOVE) return;
      lastPoint.current = p;
      const events = input.move(p, Date.now());
      if (!input.isTracing()) {
        if (hasInk.current) clearInk(); // done, failed, or "start over" pressed meanwhile
      } else if (events.some((ev) => ev.type === 'strokeStart')) startInk(p); // auto-continued
      else showInk(builder.lineTo(p[0], p[1]).build());
    },

    onTouchesUp: (e: GestureTouchEvent) => {
      if (e.changedTouches.some((t) => pointer.release(t.id))) {
        input.up();
        clearInk();
      }
      // Stay active while other fingers rest on the board, so the child can go on.
      if (e.numberOfTouches === 0) GestureStateManager.deactivate(e.handlerTag);
    },

    onTouchesCancel: (e: GestureTouchEvent) => {
      // Native may cancel only the palm: the child's stroke goes on. On the web a cancel
      // always ends the whole gesture; the stroke is dropped without a fail.
      if (e.changedTouches.some((t) => pointer.isPrimary(t.id))) drop();
    },
    onFinalize: drop, // no-op after a normal lift; catches interruptions without a cancel event
  });

  return { gesture, ink };
}
