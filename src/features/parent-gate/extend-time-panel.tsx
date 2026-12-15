/**
 * After the gate opened from "Nghỉ thôi": more time today, or the settings. Going back to
 * "Nghỉ thôi" is enough to continue: it opens home as soon as there is time again.
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { goBackOrHome } from '@/design-system/components/screen-header';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { localDateKey } from '@/features/progress/local-date-key';
import { extendToday } from '@/features/progress/progress-actions';
import { useProgressStore } from '@/features/progress/progress-store';

const EXTENSIONS = [10, 20];

export function ExtendTimePanel() {
  const extend = (minutes: number) => {
    useProgressStore.getState().update((root) => extendToday(root, localDateKey(), minutes));
    goBackOrHome();
  };
  return (
    <View style={styles.wrap}>
      <ContentImage path={MASCOT.happy} size={140} />
      <AppText variant="title" align="center">
        Cho bé học thêm?
      </AppText>
      <AppText variant="parentBody" color={colors.textMuted} align="center">
        Chỉ tính cho hôm nay, giới hạn mỗi ngày giữ nguyên.
      </AppText>
      {EXTENSIONS.map((minutes) => (
        <AppButton key={minutes} label={`Thêm ${minutes} phút`} onPress={() => extend(minutes)} />
      ))}
      <AppButton label="Cài đặt" icon="parent" swatch="white" onPress={() => router.replace('/parent/report')} />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignItems: 'center', gap: spacing.lg } });
