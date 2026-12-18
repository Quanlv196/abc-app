/**
 * Top half of screen 11 for one child: letters, numbers and shapes learned, minutes per day of this
 * week, pairs mixed up most. Only what the Figma shows.
 */
import { StyleSheet, View } from 'react-native';

import { getLearningItem, getLetters, getNumbers, getShapes } from '@/content/content-loader';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { itemLabel } from '@/features/learning-item/item-labels';
import type { ProfileProgress } from '@/features/progress/progress-types';

import { topConfusedPairs } from './progress-report';
import { ReportCard } from './report-card';
import { WeekUsageCard } from './week-usage-card';

/**
 * Narrowest a stat card may get. Column = screen − 2×24 margin (max 600): a 320–390px phone
 * fits 2 cards + gap (≥ 2×128 + 12), not 3 → the 3rd wraps and grows full width; iPad fits 3.
 */
const STAT_MIN_WIDTH = 128;

function StatCard({ label, done, total, color }: { label: string; done: number; total: number; color: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
        {label}
      </AppText>
      <AppText variant="title">{`${done}/${total}`}</AppText>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(done / Math.max(1, total)) * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function glyphOf(id: string): string {
  const item = getLearningItem(id);
  return item ? itemLabel(item) : '?';
}

export function ProgressOverview({ profile }: { profile: ProfileProgress }) {
  const learned = (items: readonly { id: string }[]) => items.filter((i) => profile.lessons[i.id]).length;
  const pairs = topConfusedPairs(profile.confusions);
  return (
    <>
      <View style={styles.stats}>
        <StatCard label="Chữ cái" done={learned(getLetters())} total={getLetters().length} color={colors.orange} />
        <StatCard label="Số" done={learned(getNumbers())} total={getNumbers().length} color={colors.blue} />
        <StatCard label="Hình dạng" done={learned(getShapes())} total={getShapes().length} color={colors.yellow} />
      </View>
      <WeekUsageCard />
      <ReportCard title="Bé hay nhầm">
        {pairs.length === 0 ? (
          <AppText variant="parentBody" color={colors.textMuted}>
            Chưa có cặp nào bé nhầm nhiều lần.
          </AppText>
        ) : (
          <View style={styles.pairs}>
            {pairs.map(([target, picked]) => (
              <View key={`${target}|${picked}`} style={styles.pair}>
                <AppText variant="counter">{`${glyphOf(target)} – ${glyphOf(picked)}`}</AppText>
              </View>
            ))}
          </View>
        )}
      </ReportCard>
    </>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: {
    flexGrow: 1,
    flexBasis: STAT_MIN_WIDTH,
    paddingVertical: spacing.md,
    paddingHorizontal: 18,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.lineSoft, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  pairs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pair: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.welcomeBottom },
});
