/**
 * Celebration for screens 09 (lesson done) and 13 (new sticker): two confetti cannons at the
 * bottom corners shoot coloured pieces up and inwards, then they flutter down and leave
 * under the bottom edge (~4.5 s), and the layer removes itself.
 * Smooth by design: ONE linear clock (UI thread) drives every piece through the pure
 * `confettiPose` worklet, and only `transform` changes per frame.
 * Pass it as `ScreenContainer`'s `overlay`. Never takes touches; skipped with Reduce Motion.
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { confettiPose, confettiTotalMs, makeConfettiPieces, type ConfettiPiece } from './falling-confetti-pieces';

/** Unmount a bit after the last piece left, in case the JS timer runs ahead of the UI thread. */
const UNMOUNT_MARGIN_MS = 150;

interface PieceProps {
  piece: ConfettiPiece;
  clock: SharedValue<number>;
  width: number;
  height: number;
}

function ConfettiPieceView({ piece, clock, width, height }: PieceProps) {
  const round = piece.shape === 'dot';
  const w = piece.size;
  const h = round ? piece.size : piece.size * 1.6;

  const animatedStyle = useAnimatedStyle(() => {
    const pose = confettiPose(piece, clock.get());
    return {
      transform: [
        { translateX: pose.x * width + pose.swayPx - w / 2 },
        { translateY: height - pose.h * height - h / 2 },
        { rotate: `${pose.rotate}deg` },
        { scaleY: pose.flipScale },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.piece, { width: w, height: h, borderRadius: round ? w / 2 : 2, backgroundColor: piece.color }, animatedStyle]}
    />
  );
}

export function FallingConfetti() {
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(() => makeConfettiPieces(), []);
  const totalMs = useMemo(() => confettiTotalMs(pieces), [pieces]);
  const clock = useSharedValue(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    clock.set(withTiming(totalMs, { duration: totalMs, easing: Easing.linear }));
    const timer = setTimeout(() => setDone(true), totalMs + UNMOUNT_MARGIN_MS);
    return () => clearTimeout(timer);
  }, [clock, totalMs]);

  if (reduceMotion || done) return null;
  return (
    <View style={styles.layer} aria-hidden>
      {pieces.map((piece, i) => (
        <ConfettiPieceView key={i} piece={piece} clock={clock} width={width} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: 'hidden', pointerEvents: 'none' },
  piece: { position: 'absolute', top: 0, left: 0 },
});
