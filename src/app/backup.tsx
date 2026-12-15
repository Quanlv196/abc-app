/**
 * Hidden parent screen (tap the mascot on screen 01 five times): copy the progress out,
 * or paste a copy back in. Minimal version for Release 1; P5 moves it into the parent area.
 */
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { colors, radius, spacing, typeScale } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { exportProgressJson, importProgressJson } from '@/features/progress/progress-backup';
import { useHydrationStatus } from '@/features/progress/progress-hydration-status';
import { ProgressRecoveryPasteForm } from '@/features/progress/progress-recovery-paste-form';
import { copyOrShareText } from '@/lib/copy-or-share-text';

const COPY_MESSAGES = {
  copied: 'Đã sao chép. Dán vào Ghi chú (hoặc tin nhắn cho chính mình) để giữ lại.',
  shared: 'Đã chia sẻ bản sao lưu.',
  failed: 'Không sao chép tự động được. Hãy chọn và chép nội dung dưới đây:',
};

export default function BackupScreen() {
  const newerVersion = useHydrationStatus((s) => s.newerVersion);
  const [copy, setCopy] = useState<{ result: keyof typeof COPY_MESSAGES; text: string } | null>(null);
  useScreenAudio(); // silence the welcome voice

  const copyProgress = async () => {
    const text = exportProgressJson();
    setCopy({ result: await copyOrShareText(text), text });
  };

  return (
    <ScreenContainer decorated={false}>
      <ScreenHeader title="Sao lưu" />
      {newerVersion ? (
        <AppText variant="parentBody">Dữ liệu trên máy từ phiên bản app mới hơn. Hãy cập nhật app trước khi sao lưu hoặc khôi phục.</AppText>
      ) : (
        <>
          <View style={styles.section}>
            <AppText variant="body">1. Giữ một bản tiến độ của bé</AppText>
            <AppText variant="parentBody" color={colors.textMuted}>
              Tiến độ chỉ nằm trên iPad này. Xóa icon app là mất, nên hãy sao chép ra ngoài trước.
            </AppText>
            <AppButton label="Sao chép tiến độ" onPress={() => void copyProgress()} />
            {copy ? <AppText variant="parentBody">{COPY_MESSAGES[copy.result]}</AppText> : null}
            {copy?.result === 'failed' ? (
              <TextInput value={copy.text} editable={false} multiline style={styles.manualCopy} accessibilityLabel="Bản sao lưu" />
            ) : null}
          </View>
          <View style={styles.section}>
            <AppText variant="body">2. Khôi phục từ bản đã giữ</AppText>
            <ProgressRecoveryPasteForm restore={importProgressJson} confirm />
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, padding: spacing.md, borderRadius: radius.card, backgroundColor: colors.surface },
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
