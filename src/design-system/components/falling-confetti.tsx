/**
 * Celebration shower for screens 09 (lesson done) and 13 (new sticker): coloured pieces fall
 * from the top over the whole screen in two waves, then the layer removes itself (~4 s).
 * Pass it as `ScreenContainer`'s `overlay`. Never takes touches; skipped with Reduce Motion.
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { confettiTotalMs, makeConfettiPieces, type ConfettiPiece } from './falling-confetti-pieces';

/** Start just above the top edge and land just below the bottom one. */
const EDGE = 24;
/** Unmount a bit after the last landing, in case the JS timer runs ahead of the UI thread. */
const UNMOUNT_MARGIN_MS = 150;

function FallingPiece({ piece, width, height }: { piece: ConfettiPiece; width: number; height: number }) {
  const fall = useSharedValue(0);

  useEffect(() => {
    fall.set(withDelay(piece.delay, withTiming(1, { duration: piece.duration, easing: Easing.in(Easing.quad) })));
  }, [fall, piece]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = fall.get();
    return {
      opacity: p === 0 ? 0 : Math.min(1, (1 - p) * 8), // hidden before its wave, fades on landing
      transform: [
        { translateX: piece.x * width + piece.drift * p },
        { translateY: -EDGE + p * (height + 2 * EDGE) },
        { rotate: `${piece.rotateTo * p}deg` },
      ],
    };
  });

  const round = piece.shape === 'dot';
  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: piece.size,
          height: round ? piece.size : piece.size * 1.6,
          borderRadius: round ? piece.size / 2 : 2,
          backgroundColor: piece.color,
        },
        animatedStyle,
      ]}
    />
  );
}

export function FallingConfetti() {
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(() => makeConfettiPieces(), []);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), confettiTotalMs(pieces) + UNMOUNT_MARGIN_MS);
    return () => clearTimeout(timer);
  }, [pieces]);

  if (reduceMotion || done) return null;
  return (
    <View style={styles.layer} aria-hidden>
      {pieces.map((piece, i) => (
        <FallingPiece key={i} piece={piece} width={width} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: 'hidden', pointerEvents: 'none' },
  piece: { position: 'absolute', top: 0, left: 0 },
});
