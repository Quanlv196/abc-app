/**
 * "Paste backup JSON" form (validated by parseProgressJson), shared by the recovery screen
 * and the backup panel. With `confirm` it first shows whose progress the copy holds,
 * because restoring replaces good data, and refuses a partly damaged copy. Without it (data
 * already broken) such a copy is better than nothing, but only after asking. Nothing leaves
 * the device.
 */
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { colors, radius, spacing, typeScale } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

import { countRawProfiles, parseProgressJson, restoreFromJson, type RestoreResult } from './progress-recovery-actions';

export const RESTORE_ERRORS: Record<Exclude<RestoreResult, { ok: true }>['reason'], string> = {
  'invalid-json': 'Không đọc được nội dung đã dán (không phải JSON hợp lệ).',
  'not-progress': 'Nội dung này không phải bản sao lưu tiến độ của Bé vui học.',
  'newer-version': 'Bản sao lưu này từ phiên bản app mới hơn. Hãy cập nhật app trước.',
  'read-only': 'Dữ liệu trên máy từ phiên bản app mới hơn. Hãy cập nhật app trước khi khôi phục.',
  'damaged-profile': 'Bản sao lưu này bị hỏng một phần (có bé không đọc được) nên app chưa thay đổi gì. Hãy dùng bản khác.',
  'backup-failed': 'Chưa sao lưu được dữ liệu cũ (bộ nhớ có thể đã đầy) nên app chưa thay đổi gì.',
  'write-failed': 'Máy không ghi được dữ liệu (bộ nhớ có thể đã đầy) nên app chưa thay đổi gì.',
};

export interface ProgressRecoveryPasteFormProps {
  restore?: (text: string) => Promise<RestoreResult>;
  confirm?: boolean;
}

export function ProgressRecoveryPasteForm({ restore = restoreFromJson, confirm = false }: ProgressRecoveryPasteFormProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  /** The question shown while waiting for the parent's answer. */
  const [pending, setPending] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  const change = (value: string) => {
    setText(value);
    setPending(null);
    setError(null);
    setRestored(false);
  };

  const apply = async () => {
    const result = await restore(text.trim());
    if (!result.ok) {
      setPending(null);
      setError(RESTORE_ERRORS[result.reason]);
      return;
    }
    change('');
    setRestored(true);
  };

  const submit = () => {
    const parsed = parseProgressJson(text.trim());
    if (!parsed.ok) {
      setError(RESTORE_ERRORS[parsed.reason]);
      return;
    }
    const { profiles } = parsed.root;
    const children = profiles.map((p) => `${p.name} (${p.totalStars} sao)`).join(', ');
    const total = countRawProfiles(text.trim());
    if (profiles.length < total) {
      if (confirm) setError(RESTORE_ERRORS['damaged-profile']);
      else setPending(`Chỉ đọc được ${profiles.length}/${total} bé trong bản này: ${children}. Vẫn khôi phục?`);
    } else if (confirm) setPending(`Bản này có: ${children}. Toàn bộ tiến độ hiện tại sẽ bị thay bằng bản này.`);
    else void apply();
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="parentBody">Dán dữ liệu sao lưu (JSON):</AppText>
      <TextInput
        value={text}
        onChangeText={change}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        placeholder='{"state": …}'
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        accessibilityLabel="Dữ liệu sao lưu"
      />
      {error ? <AppText variant="caption" color={colors.pinkShadow} accessibilityLiveRegion="polite">{error}</AppText> : null}
      {restored ? <AppText variant="parentBody" color={colors.greenShadow} accessibilityLiveRegion="polite">Đã khôi phục tiến độ.</AppText> : null}
      {pending ? (
        <>
          <AppText variant="parentBody">{pending}</AppText>
          <AppButton label={confirm ? 'Thay bằng bản này' : 'Khôi phục'} swatch="pink" onPress={() => void apply()} />
          <AppButton label="Thôi" swatch="white" onPress={() => setPending(null)} />
        </>
      ) : text.trim().length > 0 ? (
        <AppButton label="Khôi phục từ dữ liệu dán" swatch="blue" onPress={submit} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  input: {
    ...typeScale.parentBody, // 16 px: below that Safari zooms into the field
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
