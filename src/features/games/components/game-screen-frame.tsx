/**
 * Shared layout of the games (Figma 08 `7:214`): back + progress "3/5", mascot with the
 * question, the question's own content, the answer cards and a line of praise.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { IconButton } from '@/design-system/components/icon-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { goBackOrHome } from '@/design-system/components/screen-header';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

import type { GameSession } from '../use-game-session';

import { AnswerChoicesRow } from './answer-choices-row';

export interface GameScreenFrameProps {
  session: GameSession;
  question: string;
  children: ReactNode;
}

export function GameScreenFrame({ session, question, children }: GameScreenFrameProps) {
  const { state, round, roundCount, pick } = session;
  const missed = state.wrongThisRound.length > 0;
  const praise = state.answered ? 'Đúng rồi! Giỏi quá!' : missed ? 'Gần đúng rồi, thử lại nhé!' : ' ';
  const mascot = state.answered ? MASCOT.happy : missed ? MASCOT.encourage : MASCOT.thinking;
  return (
    <ScreenContainer>
      <View style={styles.header}>
        <IconButton icon="back" onPress={goBackOrHome} accessibilityLabel="Quay lại" />
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${((state.round + 1) / roundCount) * 100}%` }]} />
        </View>
        <AppText variant="counter">{`${state.round + 1}/${roundCount}`}</AppText>
      </View>
      <View style={styles.question}>
        <ContentImage path={mascot} size={96} />
        <View style={styles.bubble}>
          <AppText variant="button">{question}</AppText>
        </View>
      </View>
      <View style={styles.content}>{children}</View>
      <AnswerChoicesRow round={round} state={state} onPick={pick} />
      <AppText variant="button" align="center" color={state.answered ? colors.greenShadow : colors.textMuted}>
        {praise}
      </AppText>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  track: { flex: 1, height: 18, borderRadius: 9, backgroundColor: colors.lineSoft, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 9, backgroundColor: colors.green },
  question: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bubble: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: radius.badge,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
  content: { gap: spacing.md, marginBottom: spacing.xs },
});
