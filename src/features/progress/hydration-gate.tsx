/**
 * Blocks the app until progress is safely hydrated.
 *  hydrating → blank cream screen (max ~3s, then "timeout" recovery view)
 *  recovery/timeout → ProgressRecoveryScreen
 *  ready → app; plus a banner when new progress is not being saved (data from a newer app
 *          version → read-only, or the last write failed).
 * Re-checks `hasHydrated()` after mount (hydration may finish before we subscribe).
 */
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { diag } from '@/features/diagnostics/diag-log';

import { setHydrationStatus, useHydrationStatus } from './progress-hydration-status';
import { ProgressRecoveryScreen } from './progress-recovery-screen';
import { useProgressStore } from './progress-store';

export const HYDRATION_TIMEOUT_MS = 3000;

export function HydrationGate({ children }: { children: ReactNode }) {
  const phase = useHydrationStatus((s) => s.phase);
  const newerVersion = useHydrationStatus((s) => s.newerVersion);
  const writeFailed = useHydrationStatus((s) => s.writeFailed);

  useEffect(() => {
    if (useProgressStore.persist.hasHydrated() && useHydrationStatus.getState().phase === 'hydrating') {
      setHydrationStatus({ phase: 'ready' });
    }
    const timer = setTimeout(() => {
      if (useHydrationStatus.getState().phase !== 'hydrating') return;
      diag('progress hydrate timeout');
      setHydrationStatus({ phase: 'timeout' });
    }, HYDRATION_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  if (phase === 'hydrating') return <View style={styles.blank} />;
  if (phase === 'recovery' || phase === 'timeout') return <ProgressRecoveryScreen />;
  const warning = newerVersion
    ? 'Cần cập nhật app — đang ở chế độ chỉ xem, tiến độ mới sẽ không được lưu.'
    : writeFailed
      ? 'Chưa lưu được tiến độ mới — bộ nhớ máy có thể đã đầy. Nhờ bố mẹ dọn bớt nhé.'
      : null;
  return (
    <View style={styles.fill}>
      {children}
      {warning ? (
        <View style={styles.banner}>
          <AppText variant="caption" color={colors.white} align="center">
            {warning}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: colors.bgCream },
  fill: { flex: 1 },
  banner: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.textPrimary,
    pointerEvents: 'none',
  },
});
