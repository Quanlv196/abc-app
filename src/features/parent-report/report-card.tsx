/** White card with a title, the building block of screen 11 (Figma `8:277`). */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

export function ReportCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <AppText variant="body">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    gap: spacing.sm,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
});
