/**
 * The piece in the child's hand, above board and tray. Its centre and size live in shared
 * values written by the drag gesture, so following the finger renders nothing in React.
 * `grow` goes from the tray shrink to 1: lifted, the piece takes its size on the board.
 */
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { PuzzlePiece } from '@/content/shape-content-types';

import { pieceSizePx } from './puzzle-layout';
import { ShapeSvg } from './shape-svg';

export interface PieceDragValues {
  /** Centre of the lifted piece, play-area px. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  grow: SharedValue<number>;
}

export interface DraggedPieceProps {
  piece: PuzzlePiece;
  scale: number;
  drag: PieceDragValues;
}

export function DraggedPiece({ piece, scale, drag }: DraggedPieceProps) {
  const { width, height } = pieceSizePx(piece, scale);
  const follow = useAnimatedStyle(() => ({
    transform: [{ translateX: drag.x.get() - width / 2 }, { translateY: drag.y.get() - height / 2 }, { scale: drag.grow.get() }],
  }));
  return (
    <Animated.View style={[styles.lifted, { width, height }, follow]}>
      <ShapeSvg shapeId={piece.shape} width={width} height={height} rotation={piece.rotation} fill={piece.color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lifted: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
});
