/**
 * "Thời gian học tuần này" (Figma 11): one bar per day and a line at the daily limit. The
 * time is counted per device, so with several children it is their time together.
 */
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useProgressStore } from '@/features/progress/progress-store';
import { useDateKey } from '@/features/session-timer/use-date-key';

import { averageMinutes, weekUsage } from './progress-report';
import { ReportCard } from './report-card';

const CHART_HEIGHT = 100;
/** A day without learning still shows a stub (Figma: 4 px). */
const MIN_BAR = 4;
/** Full height of the chart when there is no limit and little usage. */
const MIN_SCALE_MINUTES = 15;

export function WeekUsageCard() {
  const limit = useProgressStore((s) => s.settings.dailyLimitMinutes);
  const dailySeconds = useProgressStore((s) => s.device.dailySeconds);
  const severalChildren = useProgressStore((s) => s.profiles.length > 1);
  const days = weekUsage(dailySeconds, useDateKey());
  const scale = Math.max(limit ?? MIN_SCALE_MINUTES, ...days.map((d) => d.minutes));
  const heightOf = (minutes: number) => (minutes / scale) * CHART_HEIGHT;

  const summary = [
    `TB ${averageMinutes(days)} phút/ngày`,
    limit === null ? 'không giới hạn' : `giới hạn ${limit} phút`,
    ...(severalChildren ? ['chung các bé'] : []),
  ].join(' · ');

  return (
    <ReportCard title="Thời gian học tuần này">
      <AppText variant="caption" color={colors.textMuted}>
        {summary}
      </AppText>
      <View>
        <View style={styles.chart}>
          {limit === null ? null : <View style={[styles.limit, { bottom: heightOf(limit) }]} />}
          {days.map(({ label, minutes }) => (
            <View
              key={label}
              style={[styles.bar, { height: Math.max(MIN_BAR, heightOf(minutes)) }]}
              accessibilityLabel={`${label}: ${Math.round(minutes)} phút`}
            />
          ))}
        </View>
        <View style={styles.labels}>
          {days.map(({ label }) => (
            <AppText key={label} variant="caption" color={colors.textMuted} align="center" style={styles.label}>
              {label}
            </AppText>
          ))}
        </View>
      </View>
    </ReportCard>
  );
}

const styles = StyleSheet.create({
  chart: { height: CHART_HEIGHT, marginTop: spacing.xs, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' },
  bar: { width: 24, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: colors.blue },
  limit: { position: 'absolute', left: 0, right: 0, borderTopWidth: 2, borderStyle: 'dashed', borderColor: colors.orange },
  labels: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 6 },
  label: { width: 24 },
});
