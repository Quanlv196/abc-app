/**
 * Backup and restore. Progress lives only on this device, so the parent takes a copy out
 * (clipboard or share sheet; the text is shown for manual copying when both fail).
 */
import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { colors, radius, spacing, typeScale } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { exportProgressJson, importProgressJson } from '@/features/progress/progress-backup';
import { useHydrationStatus } from '@/features/progress/progress-hydration-status';
import { ProgressRecoveryPasteForm } from '@/features/progress/progress-recovery-paste-form';
import { useProgressStore } from '@/features/progress/progress-store';
import { copyOrShareText } from '@/lib/copy-or-share-text';

import { ReportCard } from './report-card';

const COPY_MESSAGES = {
  copied: 'Đã sao chép. Dán vào Ghi chú (hoặc tin nhắn cho chính mình) để giữ lại.',
  shared: 'Đã chia sẻ bản sao lưu.',
  failed: 'Không sao chép tự động được. Hãy chọn và chép nội dung dưới đây:',
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'không rõ' : `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}

export function BackupPanel() {
  const newerVersion = useHydrationStatus((s) => s.newerVersion);
  const lastBackupAt = useProgressStore((s) => s.lastBackupAt);
  const hasProfiles = useProgressStore((s) => s.profiles.length > 0); // an empty copy cannot be restored
  const [copy, setCopy] = useState<{ result: keyof typeof COPY_MESSAGES; text: string } | null>(null);

  if (newerVersion) {
    return (
      <ReportCard title="Sao lưu">
        <AppText variant="parentBody">
          Dữ liệu trên máy từ phiên bản app mới hơn. Hãy cập nhật app trước khi sao lưu hoặc khôi phục.
        </AppText>
      </ReportCard>
    );
  }

  const copyProgress = async () => {
    const now = new Date().toISOString();
    const text = exportProgressJson(now);
    const result = await copyOrShareText(text);
    if (result !== 'failed') useProgressStore.getState().update((root) => ({ ...root, lastBackupAt: now }));
    setCopy({ result, text });
  };

  return (
    <>
      <ReportCard title="Sao lưu">
        <AppText variant="body" color={lastBackupAt ? colors.greenShadow : colors.pinkShadow}>
          {lastBackupAt ? `Lần cuối: ${formatDate(lastBackupAt)}` : 'Chưa sao lưu lần nào'}
        </AppText>
        <AppText variant="parentBody" color={colors.textMuted}>
          Tiến độ chỉ nằm trên iPad này. Xóa icon app là mất, nên hãy sao chép ra ngoài trước.
        </AppText>
        {hasProfiles ? <AppButton label="Sao chép tiến độ" onPress={() => void copyProgress()} /> : null}
        {copy ? <AppText variant="parentBody" accessibilityLiveRegion="polite">{COPY_MESSAGES[copy.result]}</AppText> : null}
        {copy?.result === 'failed' ? (
          <TextInput value={copy.text} editable={false} multiline style={styles.manualCopy} accessibilityLabel="Bản sao lưu" />
        ) : null}
      </ReportCard>
      <ReportCard title="Khôi phục từ bản đã giữ">
        <ProgressRecoveryPasteForm restore={importProgressJson} confirm />
      </ReportCard>
    </>
  );
}

const styles = StyleSheet.create({
  manualCopy: {
    ...typeScale.caption,
    minHeight: 120,
    padding: spacing.sm,
    borderRadius: radius.badge,
    borderWidth: 2,
    borderColor: colors.lineSoft,
    userSelect: 'text',
  },
});
