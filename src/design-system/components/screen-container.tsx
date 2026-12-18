/**
 * Screen shell: cream background with soft decorative circles + bottom wave band
 * (Figma "Nền trang trí"; exact colours not in snapshot → low-opacity palette tints),
 * safe-area padding, and a centred content column (max width 600, works in landscape).
 */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, sizes, spacing } from '../tokens';

export interface ScreenContainerProps {
  children: ReactNode;
  /** Pinned under the scrolling content (e.g. the main AppButton). */
  footer?: ReactNode;
  background?: string;
  decorated?: boolean;
  /** Drawn last over the whole screen (e.g. `FallingConfetti`); must not take touches. */
  overlay?: ReactNode;
}

const DECOR = [
  { size: 260, left: -110, top: -90, color: colors.yellow },
  { size: 200, right: -60, top: 300, color: colors.pink },
  { size: 320, left: -140, bottom: -120, color: colors.blue },
  { size: 70, right: 0, top: 160, color: colors.green },
] as const;

export function ScreenContainer({ children, footer, background = colors.bgCream, decorated = true, overlay }: ScreenContainerProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: background }]}>
      {decorated ? (
        <View style={[StyleSheet.absoluteFill, styles.passThrough]}>
          {DECOR.map((d, i) => (
            <View
              key={i}
              style={[styles.circle, d, { width: d.size, height: d.size, borderRadius: d.size / 2, backgroundColor: d.color }]}
            />
          ))}
          <View style={styles.wave} />
        </View>
      ) : null}
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.lg }]}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>{footer}</View> : null}
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden' },
  passThrough: { pointerEvents: 'none' },
  circle: { position: 'absolute', opacity: 0.16 },
  wave: {
    position: 'absolute',
    left: -40,
    right: -40,
    bottom: -60,
    height: 160,
    borderTopLeftRadius: 400,
    borderTopRightRadius: 400,
    backgroundColor: colors.yellow,
    opacity: 0.14,
  },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  column: { width: '100%', maxWidth: sizes.contentMaxWidth, alignSelf: 'center', gap: spacing.md },
  footer: { paddingTop: spacing.sm, paddingHorizontal: spacing.lg, alignItems: 'center' },
});
