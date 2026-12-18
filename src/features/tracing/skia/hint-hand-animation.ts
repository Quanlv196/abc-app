/**
 * Demo hand: loops along the current stroke from `from` (0–1, the part already traced) to its
 * end, or taps in place on a dot, while visible.
 * Returns the transform of a hand drawn on a 24×24 grid whose fingertip is at HAND_TIP,
 * shrunk by `glyphScale` with the glyph (lower case).
 */
import { useEffect } from 'react';
import { Easing, useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import type { TraceStroke } from '@/content/content-types';

/** Pointing hand (index finger up), 24×24 grid. */
export const HAND_PATH =
  'M18.84 15.87l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z';
const HAND_TIP = { x: 11.5, y: 6.5 };
const HAND_SCALE = 1.5;

const MIN_TRAVEL_MS = 900;
const MS_PER_UNIT = 22; // calm pace: a 100-unit stroke takes ~2.2s
const PAUSE_MS = 500;

export function useHintHand(stroke: TraceStroke | undefined, visible: boolean, from = 0, glyphScale = 1) {
  const travel = useSharedValue(0);
  const length = (stroke?.length ?? 0) * (1 - from);

  useEffect(() => {
    travel.set(0);
    if (!visible) return;
    const duration = Math.max(MIN_TRAVEL_MS, length * MS_PER_UNIT);
    travel.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }),
          withDelay(PAUSE_MS, withTiming(0, { duration: 0 })),
        ),
        -1,
      ),
    );
    return () => travel.set(0); // replaces the running loop
  }, [travel, visible, length, stroke, from]);

  const points = stroke?.points ?? (stroke ? [stroke.center ?? stroke.start] : [[0, 0] as [number, number]]);

  const handScale = HAND_SCALE * glyphScale;

  return useDerivedValue(() => {
    const at = (from + travel.get() * (1 - from)) * (points.length - 1);
    const i = Math.min(Math.floor(at), points.length - 1);
    const a = points[i]!;
    const b = points[Math.min(i + 1, points.length - 1)]!;
    const x = a[0] + (b[0] - a[0]) * (at - i);
    const y = a[1] + (b[1] - a[1]) * (at - i);
    // A dot has nowhere to travel: bob the hand so it reads as "tap here".
    const bob = points.length === 1 ? Math.sin(travel.get() * Math.PI) * 5 * glyphScale : 0;
    return [
      { translateX: x - HAND_TIP.x * handScale },
      { translateY: y + bob - HAND_TIP.y * handScale },
      { scale: handScale },
    ];
  });
}
