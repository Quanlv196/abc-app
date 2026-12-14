/**
 * Full-screen notice shown when the PWA is opened in a normal Safari tab instead of from
 * the Home Screen icon. Progress lives in the icon app's storage, so learning in a tab
 * would look like "lost progress". Parent-facing copy.
 */
import { StyleSheet, View } from 'react-native';

import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

const STEPS = [
  'Chạm nút Chia sẻ (ô vuông có mũi tên lên) trên thanh Safari.',
  'Chọn "Thêm vào MH chính" rồi chạm "Thêm".',
  'Mở "Bé vui học" từ biểu tượng trên màn hình chính.',
];

export function OpenFromHomeScreenScreen() {
  return (
    <ScreenContainer>
      <View style={styles.center}>
        <ContentImage path={MASCOT.wave} size={160} />
        <AppText variant="title" align="center">
          Mở app từ biểu tượng nhé!
        </AppText>
        <AppText variant="body" color={colors.textMuted} align="center">
          Tiến độ học của bé được lưu trong app trên màn hình chính, không phải trong tab Safari này.
        </AppText>
        <View style={styles.card}>
          {STEPS.map((step, i) => (
            <View key={step} style={styles.step}>
              <View style={styles.badge}>
                <AppText variant="counter" color={colors.white}>
                  {i + 1}
                </AppText>
              </View>
              <AppText variant="parentBody" style={styles.stepText}>
                {step}
              </AppText>
            </View>
          ))}
        </View>
        <AppText variant="caption" color={colors.textMuted} align="center">
          Nếu đã có biểu tượng, hãy đóng tab này và mở từ biểu tượng.
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.xl },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { flex: 1 },
});
