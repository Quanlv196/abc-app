/**
 * Screen 17 — Ghép hình (mockup `17-ghep-hinh`, `?gameId=`): a picture's dashed outline, the
 * pieces shuffled in the tray, already turned. Drag a piece onto its place: it snaps in and
 * its shape is named. "Gợi ý" blinks a place and its piece. The finished picture → screen 09.
 * Board and tray sizes are fixed when the screen opens: turning the iPad never rescales a
 * picture half built.
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getGame } from '@/content/content-loader';
import type { BuildPictureGame } from '@/content/content-types';
import type { Puzzle } from '@/content/shape-content-types';
import { AppButton } from '@/design-system/components/app-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { SpeakerButton } from '@/design-system/components/speaker-button';
import { colors, radius, sizes, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { gameCompleteHref } from '@/features/navigation/game-hrefs';
import { GAMES_HUB_HREF } from '@/features/navigation/index-route-hrefs';
import { DraggedPiece } from '@/features/puzzle/draggable-piece';
import { PuzzleBoard } from '@/features/puzzle/puzzle-board';
import { availablePlayArea, puzzleLayout } from '@/features/puzzle/puzzle-layout';
import { PuzzleTray } from '@/features/puzzle/puzzle-tray';
import { usePieceDragGesture } from '@/features/puzzle/use-piece-drag-gesture';
import { usePickedPuzzle, usePuzzleGame } from '@/features/puzzle/use-puzzle-game';

export default function BuildPictureScreen() {
  const { gameId } = useLocalSearchParams<{ gameId: string }>();
  const game = getGame(gameId ?? '');
  const puzzle = usePickedPuzzle();
  if (game?.type !== 'build_picture' || !puzzle) return <Redirect href={GAMES_HUB_HREF} />;
  return <BuildPicture key={game.id} game={game} puzzle={puzzle} />;
}

function useLockedLayout(pieceCount: number) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [layout] = useState(() => {
    const column = Math.min(width - spacing.lg * 2, sizes.contentMaxWidth);
    return puzzleLayout(availablePlayArea(column, height, insets.top + insets.bottom), pieceCount);
  });
  return layout;
}

function BuildPicture({ game, puzzle }: { game: BuildPictureGame; puzzle: Puzzle }) {
  const play = usePuzzleGame(game, puzzle, (stars) => router.replace(gameCompleteHref(game, stars)));
  const layout = useLockedLayout(puzzle.pieces.length);
  const { gesture, drag } = usePieceDragGesture(layout, puzzle.pieces, play);
  const placedCount = Object.keys(play.state.placed).length;
  const liftedPiece = play.lifted === undefined ? undefined : puzzle.pieces[play.lifted];

  return (
    <ScreenContainer footer={<AppButton label="Gợi ý" swatch="blue" onPress={play.showHint} />}>
      <ScreenHeader title={game.title} right={<SpeakerButton onPress={play.repeatPrompt} size={sizes.iconButton} />} />
      <View style={styles.chip}>
        <AppText variant="body" color={colors.pinkShadow}>{`${puzzle.name} · ${placedCount}/${puzzle.pieces.length} mảnh`}</AppText>
      </View>
      <GestureDetector gesture={gesture} touchAction="none">
        <View style={[styles.playArea, { width: layout.width, height: layout.height }]}>
          <PuzzleBoard state={play.state} board={layout.board} scale={layout.scale} hint={play.hint} />
          <PuzzleTray state={play.state} layout={layout} lifted={play.lifted} hint={play.hint} />
          {liftedPiece ? <DraggedPiece piece={liftedPiece} scale={layout.scale} drag={drag} /> : null}
        </View>
      </GestureDetector>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  playArea: { alignSelf: 'center' },
});
