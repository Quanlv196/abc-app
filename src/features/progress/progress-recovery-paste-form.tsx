/**
 * "Paste backup JSON" form for the recovery screen (validated by parseProgressJson,
 * shared with the P5 restore flow). Nothing leaves the device.
 */
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { colors, radius, spacing, typeScale } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

import { restoreFromJson, type RestoreResult } from './progress-recovery-actions';

export const RESTORE_ERRORS: Record<Exclude<RestoreResult, { ok: true }>['reason'], string> = {
  'invalid-json': 'Không đọc được nội dung đã dán (không phải JSON hợp lệ).',
  'not-progress': 'Nội dung này không phải bản sao lưu tiến độ của Bé vui học.',
  'newer-version': 'Bản sao lưu này từ phiên bản app mới hơn. Hãy cập nhật app trước.',
  'backup-failed': 'Chưa sao lưu được dữ liệu cũ (bộ nhớ có thể đã đầy) nên app chưa thay đổi gì.',
};

export function ProgressRecoveryPasteForm() {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const result = await restoreFromJson(text.trim());
    setError(result.ok ? null : RESTORE_ERRORS[result.reason]);
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="parentBody">Dán dữ liệu sao lưu (JSON):</AppText>
      <TextInput
        value={text}
        onChangeText={setText}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        placeholder='{"state": …}'
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        accessibilityLabel="Dữ liệu sao lưu"
      />
      {error ? <AppText variant="caption" color={colors.pinkShadow}>{error}</AppText> : null}
      {text.trim().length > 0 ? <AppButton label="Khôi phục từ dữ liệu dán" swatch="blue" onPress={() => void submit()} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  input: {
    ...typeScale.caption,
    minHeight: 120,
    padding: spacing.sm,
    borderRadius: radius.badge,
    borderWidth: 2,
    borderColor: colors.lineSoft,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
});
