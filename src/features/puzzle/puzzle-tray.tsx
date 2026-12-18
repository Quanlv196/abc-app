/**
 * The tray (mockup 17 "Khay mảnh ghép"): the pieces still to place, each shrunk into its own
 * cell and already turned the right way. A piece keeps its cell; a placed or lifted piece
 * leaves it empty. Display only: the play area's gesture finds the cell under a finger.
 */
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/design-system/tokens';

import { HintBlink } from './hint-blink';
import type { PuzzleHint } from './puzzle-board';
import { pieceSizePx, trayShrink, type PuzzleLayout } from './puzzle-layout';
import { isPiecePlaced, type PuzzleSessionState } from './puzzle-session';
import { ShapeSvg } from './shape-svg';

const TRAY_FILL = 'rgba(255, 255, 255, 0.7)';

export interface PuzzleTrayProps {
  state: PuzzleSessionState;
  layout: PuzzleLayout;
  /** The piece in the child's hand, drawn by `DraggedPiece` instead. */
  lifted: number | undefined;
  hint: PuzzleHint | undefined;
}

export function PuzzleTray({ state, layout, lifted, hint }: PuzzleTrayProps) {
  const { tray, cells, scale } = layout;
  return (
    <>
      <View style={[styles.tray, { left: tray.x, top: tray.y, width: tray.width, height: tray.height }]} />
      {state.tray.map((pieceIndex, spot) => {
        const cell = cells[spot];
        if (!cell || pieceIndex === lifted || isPiecePlaced(state, pieceIndex)) return null;
        const piece = state.pieces[pieceIndex]!;
        const size = pieceSizePx(piece, scale);
        const shrink = trayShrink(piece, cell, scale);
        return (
          <HintBlink
            key={pieceIndex}
            active={hint?.piece === pieceIndex}
            token={hint?.token ?? 0}
            style={[styles.cell, { left: cell.x, top: cell.y, width: cell.width, height: cell.height }]}
          >
            <View style={{ transform: [{ scale: shrink }] }}>
              <ShapeSvg shapeId={piece.shape} width={size.width} height={size.height} rotation={piece.rotation} fill={piece.color} />
            </View>
          </HintBlink>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  tray: {
    position: 'absolute',
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: colors.lineSoft,
    backgroundColor: TRAY_FILL,
  },
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
});
