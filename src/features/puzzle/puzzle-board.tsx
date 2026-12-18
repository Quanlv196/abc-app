/**
 * The picture board (mockup 17 "Bảng ghép"): a white card where every slot shows either its
 * placed piece or a dashed outline, in drawing order, so the door's outline stays visible on
 * a placed wall and a placed door covers the wall. "Gợi ý" blinks the hinted outline.
 */
import { StyleSheet, View } from 'react-native';

import { colors, radius, solidShadow } from '@/design-system/tokens';

import { HintBlink } from './hint-blink';
import type { Rect } from './puzzle-layout';
import { slotsInDrawingOrder, type PuzzleSessionState } from './puzzle-session';
import { ShapeSvg, type ShapeOutline } from './shape-svg';

/** The mockup's outline: soft purple dashes over a half-white fill. */
const OUTLINE: ShapeOutline = { color: colors.dashedOutline, width: 2.5, dash: [8, 6] };
const HINT_OUTLINE: ShapeOutline = { color: colors.blue, width: 5, dash: [8, 6] };
const OUTLINE_FILL_OPACITY = 0.7;

export interface PuzzleHint {
  slot: number;
  piece: number;
  /** New for every press of "Gợi ý". */
  token: number;
}

export interface PuzzleBoardProps {
  state: PuzzleSessionState;
  board: Rect;
  scale: number;
  hint: PuzzleHint | undefined;
}

export function PuzzleBoard({ state, board, scale, hint }: PuzzleBoardProps) {
  return (
    <View style={[styles.card, { left: board.x, top: board.y, width: board.width, height: board.height }]}>
      {slotsInDrawingOrder(state).map((slotIndex) => {
        const slot = state.pieces[slotIndex]!;
        const placedPiece = state.placed[slotIndex];
        const hinted = hint?.slot === slotIndex;
        const position = { left: slot.x * scale, top: slot.y * scale };
        const size = { shapeId: slot.shape, width: slot.width * scale, height: slot.height * scale, rotation: slot.rotation };
        if (placedPiece !== undefined) {
          return (
            <View key={slotIndex} style={[styles.slot, position]}>
              <ShapeSvg {...size} fill={state.pieces[placedPiece]!.color} />
            </View>
          );
        }
        return (
          <HintBlink key={slotIndex} active={hinted} token={hint?.token ?? 0} style={[styles.slot, position]}>
            <ShapeSvg {...size} fill={colors.white} fillOpacity={OUTLINE_FILL_OPACITY} stroke={hinted ? HINT_OUTLINE : OUTLINE} />
          </HintBlink>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  slot: { position: 'absolute' },
});
