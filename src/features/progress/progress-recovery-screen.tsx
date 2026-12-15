/**
 * Recovery screen (parent-facing) when stored progress cannot be read, or hydration
 * timed out. The unreadable data was already copied to `abc-progress.backup.<ts>`.
 * Options: restore the newest READABLE backup · paste backup JSON · start over (2-step
 * confirm). Timeout: retry hydration. Nothing is sent anywhere.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { diag } from '@/features/diagnostics/diag-log';

import { setHydrationStatus, useHydrationStatus } from './progress-hydration-status';
import { findUsableBackups, restoreFromBackup, startOver, type UsableBackup } from './progress-recovery-actions';
import { ProgressRecoveryPasteForm, RESTORE_ERRORS } from './progress-recovery-paste-form';
import { useProgressStore } from './progress-store';

function retryHydration(): void {
  setHydrationStatus({ phase: 'hydrating' });
  Promise.resolve(useProgressStore.persist.rehydrate()).catch((e: unknown) => diag('rehydrate failed', e));
}

export function ProgressRecoveryScreen() {
  const { phase, errorMessage, backupKey } = useHydrationStatus();
  const [backups, setBackups] = useState<UsableBackup[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    findUsableBackups().then(setBackups, (e: unknown) => diag('list backups failed', e));
  }, []);

  if (phase === 'timeout') {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ContentImage path={MASCOT.thinking} size={140} />
          <AppText variant="title" align="center">Đang tải lâu hơn bình thường</AppText>
          <AppButton label="Thử lại" onPress={retryHydration} />
        </View>
      </ScreenContainer>
    );
  }

  const newest = backups[0];
  return (
    <ScreenContainer>
      <View style={styles.center}>
        <ContentImage path={MASCOT.encourage} size={140} />
        <AppText variant="title" align="center">Không đọc được dữ liệu học</AppText>
        <AppText variant="parentBody" color={colors.textMuted} align="center">
          {backupKey
            ? `App chưa ghi đè gì. Dữ liệu cũ đã được sao lưu (${backupKey}).`
            : 'App chưa ghi đè gì, nhưng CHƯA sao lưu được dữ liệu cũ (bộ nhớ có thể đã đầy).'}
        </AppText>
        {errorMessage ? <AppText variant="caption" color={colors.textMuted}>Chi tiết: {errorMessage}</AppText> : null}
      </View>

      {newest ? (
        <AppButton
          label={
            newest.rawProfiles > newest.profiles
              ? `Khôi phục bản sao (${newest.profiles}/${newest.rawProfiles} bé đọc được)`
              : `Khôi phục bản sao (${newest.profiles} bé)`
          }
          swatch="green"
          onPress={() => {
            restoreFromBackup(newest.key).then(
              (r) => setActionError(r.ok ? null : RESTORE_ERRORS[r.reason]),
              (e: unknown) => diag('restore backup failed', e),
            );
          }}
        />
      ) : null}

      {actionError ? <AppText variant="parentBody" color={colors.pinkShadow} align="center">{actionError}</AppText> : null}

      <ProgressRecoveryPasteForm />

      {confirmReset ? (
        <View style={styles.confirm}>
          <AppText variant="parentBody" align="center">
            Bắt đầu lại với hồ sơ mới? Bản sao dữ liệu cũ sẽ được giữ trên máy.
          </AppText>
          <AppButton label="Đồng ý, bắt đầu lại" swatch="pink" onPress={() => {
              startOver().then(
                (result) => setActionError(result === 'ok' ? null : RESTORE_ERRORS[result]),
                (e: unknown) => diag('start over failed', e),
              );
            }}
          />
          <AppButton label="Không" swatch="white" onPress={() => setConfirmReset(false)} />
        </View>
      ) : (
        <AppButton label="Bắt đầu lại" swatch="white" onPress={() => setConfirmReset(true)} />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.lg },
  confirm: { gap: spacing.md },
});
