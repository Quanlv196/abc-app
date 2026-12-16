/**
 * DEV SERVER ONLY (loaded behind `__DEV__` by the album): reach the milestones without
 * playing for hours. Goes through the real apply functions, like finished lessons/games.
 */
import { StyleSheet, View } from 'react-native';

import { getLetters, getNumbers, getShapes } from '@/content/content-loader';
import { AppButton } from '@/design-system/components/app-button';
import { spacing } from '@/design-system/tokens';
import { newSessionId } from '@/features/progress/apply-session-once';
import { useProgressStore } from '@/features/progress/progress-store';
import type { LessonStars } from '@/features/progress/progress-types';

const DAY_MS = 24 * 60 * 60 * 1000;

const game = (stars: LessonStars, daysAgo = 0) =>
  useProgressStore.getState().applyGameResult({ sessionId: newSessionId(), stars, now: new Date(Date.now() - daysAgo * DAY_MS).toISOString() });

const learnAll = (items: readonly { id: string }[]) =>
  items.forEach(({ id: itemId }) =>
    useProgressStore.getState().applyLessonResult({ sessionId: newSessionId(), itemId, stars: 3, mistakes: 0, now: new Date().toISOString() }),
  );

const ACTIONS: Record<string, () => void> = {
  '+10 sao': () => ([3, 3, 3, 1] as const).forEach((stars) => game(stars)),
  'Xong tất cả số': () => learnAll(getNumbers()),
  'Xong tất cả chữ': () => learnAll(getLetters()),
  'Xong tất cả hình': () => learnAll(getShapes()),
  '5 ngày liền': () => [4, 3, 2, 1, 0].forEach((daysAgo) => game(1, daysAgo)),
};

export function DevRewardActions() {
  return (
    <View style={styles.box}>
      {Object.entries(ACTIONS).map(([label, run]) => (
        <AppButton key={label} label={`DEV: ${label}`} swatch="white" onPress={run} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.md, marginTop: spacing.xl } });
