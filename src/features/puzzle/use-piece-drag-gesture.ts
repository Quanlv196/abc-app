/**
 * Finger → "Ghép hình" drag, one gesture over the whole play area (board + tray):
 *  - Activated on the first touch, like the trace canvas: claims the touch from the parent
 *    ScrollView on native; `touchAction="none"` on the detector does it on the web.
 *  - ONE finger drags (primary-pointer.ts): a second finger or a resting palm changes nothing.
 *  - A touch on a tray cell lifts its piece; its centre follows the finger in shared values,
 *    so moving renders nothing in React. Lifting the finger drops the piece; an interrupted
 *    gesture (cancel, finalize without a lift) puts it back in the tray, no mistake.
 *  - `runOnJS: true`: the drop runs the session logic on the JS thread.
 */
import { useRef, useState } from 'react';
import { GestureStateManager, useManualGesture, type GestureTouchEvent } from 'react-native-gesture-handler';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import type { Point } from '@/content/content-types';
import type { PuzzlePiece } from '@/content/shape-content-types';
import { createPrimaryPointer } from '@/features/tracing/primary-pointer';

import type { PieceDragValues } from './draggable-piece';
import { cellAt, centerOfRect, toPictureUnits, trayShrink, type PuzzleLayout } from './puzzle-layout';

const GROW_MS = 150;

export interface PieceDragHandlers {
  /** The piece waiting in tray spot `spot`, undefined when there is none or play is over. */
  pieceAtSpot(spot: number): number | undefined;
  lift(piece: number): void;
  /** `center`: picture units. */
  drop(piece: number, center: Point): void;
  cancel(piece: number): void;
}

interface Held {
  piece: number;
  /** From the finger to the piece's centre, px: the piece does not jump under the finger. */
  dx: number;
  dy: number;
}

export function usePieceDragGesture(layout: PuzzleLayout, pieces: readonly PuzzlePiece[], handlers: PieceDragHandlers) {
  const [pointer] = useState(createPrimaryPointer);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const grow = useSharedValue(1);
  const held = useRef<Held | null>(null);

  const letGo = (): number | undefined => {
    const piece = held.current?.piece;
    held.current = null;
    return piece;
  };

  const cancel = () => {
    pointer.releaseAny();
    const piece = letGo();
    if (piece !== undefined) handlers.cancel(piece);
  };

  const tryLift = (touch: { id: number; x: number; y: number }): boolean => {
    const spot = cellAt(layout, [touch.x, touch.y]);
    const piece = spot < 0 ? undefined : handlers.pieceAtSpot(spot);
    const cell = layout.cells[spot];
    if (piece === undefined || !cell || !pointer.accept(touch.id, false)) return false;
    const [cx, cy] = centerOfRect(cell);
    held.current = { piece, dx: cx - touch.x, dy: cy - touch.y };
    x.set(cx);
    y.set(cy);
    grow.set(trayShrink(pieces[piece]!, cell, layout.scale));
    grow.set(withTiming(1, { duration: GROW_MS }));
    handlers.lift(piece);
    return true;
  };

  const gesture = useManualGesture({
    runOnJS: true,
    shouldCancelWhenOutside: false,

    onTouchesDown: (e: GestureTouchEvent) => {
      GestureStateManager.activate(e.handlerTag);
      if (held.current) return; // one piece at a time
      e.changedTouches.some(tryLift);
    },

    onTouchesMove: (e: GestureTouchEvent) => {
      const hold = held.current;
      const touch = e.changedTouches.find((t) => pointer.isPrimary(t.id));
      if (!hold || !touch) return;
      x.set(touch.x + hold.dx);
      y.set(touch.y + hold.dy);
    },

    onTouchesUp: (e: GestureTouchEvent) => {
      // Drop where the finger left the screen: the last move may be a few px behind.
      const hold = held.current;
      const up = e.changedTouches.find((t) => pointer.isPrimary(t.id));
      if (hold && up) {
        x.set(up.x + hold.dx);
        y.set(up.y + hold.dy);
      }
      if (e.changedTouches.some((t) => pointer.release(t.id))) {
        const piece = letGo();
        if (piece !== undefined) handlers.drop(piece, toPictureUnits(layout, [x.get(), y.get()]));
      }
      if (e.numberOfTouches === 0) GestureStateManager.deactivate(e.handlerTag);
    },

    onTouchesCancel: (e: GestureTouchEvent) => {
      if (e.changedTouches.some((t) => pointer.isPrimary(t.id))) cancel();
    },
    onFinalize: cancel, // no-op after a normal drop; catches interruptions without a cancel event
  });

  const drag: PieceDragValues = { x, y, grow };
  return { gesture, drag };
}
