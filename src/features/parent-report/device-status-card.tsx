/**
 * State of the installed app: offline ready, storage protected, build id. Tapping the build
 * id 5 times switches the diagnostics overlay on or off.
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, sizes, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { toggleDiagOverlay } from '@/features/diagnostics/diag-log';
import { checkOfflineReady, reloadOfflineData } from '@/features/pwa/offline-readiness';
import { requestPersistentStorage } from '@/features/pwa/storage-persist-status';
import { BUILD_ID } from '@/lib/build-id';
import { useMultiTap } from '@/lib/use-multi-tap';

import { AppUpdateRow } from './app-update-row';
import { CompactButton } from './compact-button';
import { ReportCard } from './report-card';

const DIAG_TAPS = 5;

interface DeviceStatus {
  /** `null`: nothing to check here (native app). */
  offline: boolean | null;
  persisted: boolean | null;
}

type Reload = 'idle' | 'confirm' | 'reloading' | keyof typeof RELOAD_ERRORS;

const RELOAD_ERRORS = {
  'no-network': 'Không kết nối được máy chủ nên app chưa thay đổi gì. Thử lại khi có mạng.',
  unsaved: 'Tiến độ mới chưa ghi được vào máy nên app chưa tải lại. Hãy sao lưu trước, rồi dọn bớt bộ nhớ.',
};

/** Installing the offline files takes a while: keep looking so the parent sees it finish. */
const CHECK_EVERY_MS = 5_000;

export function DeviceStatusCard() {
  const [status, setStatus] = useState<DeviceStatus | undefined>(undefined);
  const [reload, setReload] = useState<Reload>('idle');
  const tapBuildId = useMultiTap(DIAG_TAPS, toggleDiagOverlay);

  useEffect(() => {
    let mounted = true;
    const check = () =>
      void Promise.all([checkOfflineReady(), requestPersistentStorage()]).then(([offline, persisted]) => {
        if (mounted) setStatus({ offline, persisted });
      });
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  const startReload = async () => {
    setReload('reloading');
    setReload(await reloadOfflineData());
  };

  return (
    <ReportCard title="Ứng dụng">
      {status && status.offline !== null ? (
        <>
          <AppText variant="body" color={status.offline ? colors.greenShadow : colors.pinkShadow}>
            {status.offline ? 'Sẵn sàng offline ✓' : 'Chưa sẵn sàng offline ✗'}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {status.persisted
              ? 'Trình duyệt đã hứa giữ dữ liệu khi máy đầy.'
              : 'Trình duyệt chưa hứa giữ dữ liệu khi máy đầy, nên hãy sao lưu đều.'}
          </AppText>
          <AppUpdateRow />
          {reload === 'confirm' ? (
            <>
              <AppText variant="parentBody">App sẽ mở lại từ đầu, tiến độ của bé giữ nguyên. Giữ mạng và để app mở tới khi ở đây hiện lại “Sẵn sàng offline ✓”.</AppText>
              <View style={styles.row}>
                <CompactButton label="Thôi" onPress={() => setReload('idle')} />
                <CompactButton label="Tải lại" swatch="blue" onPress={() => void startReload()} />
              </View>
            </>
          ) : reload === 'reloading' ? (
            <AppText variant="parentBody">Đang tải lại…</AppText>
          ) : (
            <View style={styles.row}>
              <CompactButton label="Tải lại dữ liệu offline" onPress={() => setReload('confirm')} />
            </View>
          )}
          {reload === 'no-network' || reload === 'unsaved' ? (
            <AppText variant="parentBody" color={colors.pinkShadow} accessibilityLiveRegion="polite">
              {RELOAD_ERRORS[reload]}
            </AppText>
          ) : null}
        </>
      ) : null}
      <Pressable onPress={tapBuildId} style={styles.build} accessibilityLabel={`Phiên bản ${BUILD_ID}`}>
        <AppText variant="caption" color={colors.textMuted}>
          Phiên bản {BUILD_ID}
        </AppText>
      </Pressable>
    </ReportCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  build: { minHeight: sizes.iconButtonSmall, justifyContent: 'center', alignSelf: 'flex-start' },
});
