/**
 * "Cài đặt" (Figma 11): daily limit for this device and sound effects. Figma's "Nhạc nền"
 * and "Giọng đọc" are left out: the app has no music and a single voice.
 */
import { StyleSheet, Switch, View } from 'react-native';

import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { updateSettings } from '@/features/progress/progress-actions';
import { useProgressStore } from '@/features/progress/progress-store';

import { OptionChips } from './option-chips';
import { ReportCard } from './report-card';

const LIMITS: { value: number | null; label: string }[] = [
  { value: null, label: 'Tắt' },
  // QA of "Nghỉ thôi" on the dev server.
  ...(__DEV__ ? [{ value: 1, label: '1' }] : []),
  ...[10, 15, 20, 30].map((value) => ({ value, label: String(value) })),
];

/** react-native-web paints the thumb of a switched-on Switch teal unless told otherwise. */
const WEB_THUMB = { activeThumbColor: colors.white } as object;

export function SettingsSection() {
  const { dailyLimitMinutes, sfxEnabled } = useProgressStore((s) => s.settings);
  const change = (patch: Parameters<typeof updateSettings>[1]) =>
    useProgressStore.getState().update((root) => updateSettings(root, patch));
  return (
    <ReportCard title="Cài đặt">
      <AppText variant="parentBody">Giới hạn mỗi ngày (phút)</AppText>
      <OptionChips
        name="Giới hạn mỗi ngày"
        options={LIMITS}
        selected={dailyLimitMinutes}
        onSelect={(value) => change({ dailyLimitMinutes: value })}
      />
      <AppText variant="caption" color={colors.textMuted}>
        Tính chung cho cả iPad. Đang tô hoặc chơi dở thì bé được làm nốt, tối đa 3 phút.
      </AppText>
      <View style={styles.row}>
        <AppText variant="parentBody" style={styles.label}>
          Âm hiệu ứng
        </AppText>
        <Switch
          value={sfxEnabled}
          onValueChange={(value) => change({ sfxEnabled: value })}
          trackColor={{ true: colors.green, false: colors.gray300 }}
          thumbColor={colors.white}
          {...WEB_THUMB}
          accessibilityLabel="Âm hiệu ứng"
        />
      </View>
    </ReportCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingTop: spacing.xs,
    borderTopWidth: 2,
    borderColor: colors.lineSoft,
  },
  label: { flex: 1 },
});
