/**
 * Home (03) entry card (Figma: white card 342×150, radius 28, big glyph/icon block on the
 * left, title + subtitle + optional progress bar on the right).
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { NewDot } from '@/design-system/components/new-dot';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

export interface HomeEntryCardProps {
  title: string;
  subtitle: string;
  art: ReactNode;
  accent: string;
  /** 0..1 — omitted for entries without progress (games). */
  progress?: number;
  /** Something new behind this card: dot in the corner. */
  hasNew?: boolean;
  onPress: () => void;
}

export function HomeEntryCard({ title, subtitle, art, accent, progress, hasNew, onPress }: HomeEntryCardProps) {
  return (
    <PressScalePressable onPress={onPress} accessibilityLabel={hasNew ? `${title}, có mới` : title} style={styles.card}>
      <View style={styles.art}>{art}</View>
      <View style={styles.text}>
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="body" color={colors.textMuted}>
          {subtitle}
        </AppText>
        {progress !== undefined ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`, backgroundColor: accent }]} />
          </View>
        ) : null}
      </View>
      {hasNew ? <NewDot /> : null}
    </PressScalePressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 150,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  art: { width: 104, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 4 },
  track: { height: 12, borderRadius: 6, backgroundColor: colors.lineSoft, overflow: 'hidden', marginTop: spacing.xs },
  fill: { height: '100%', borderRadius: 6 },
});
