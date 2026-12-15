/**
 * "Nghỉ thôi" (no Figma node): today's time is used up. Opens home by itself as soon as
 * there is time again: a new day (checked every 30 s and when the app comes back), or a
 * parent gave more minutes / switched the limit off.
 */
import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getFeedback } from '@/content/content-loader';
import { ContentImage } from '@/design-system/components/content-image';
import { IconButton } from '@/design-system/components/icon-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { playBedtime } from '@/features/feedback/feedback-player';
import { parentGateHref } from '@/features/parent-gate/parent-gate-next';
import { revokeParentSession } from '@/features/parent-gate/parent-session-store';
import { useProgressStore } from '@/features/progress/progress-store';
import { isLimitReached } from '@/features/session-timer/daily-usage-tracker';
import { useDateKey } from '@/features/session-timer/use-date-key';

export default function RestScreen() {
  const dateKey = useDateKey();
  const resting = useProgressStore((s) => isLimitReached(s, dateKey));
  useScreenAudio(() => {
    revokeParentSession();
    if (resting) playBedtime();
  });
  if (!resting) return <Redirect href="/home" />;

  const mascot = getFeedback().sets.bedtime?.image?.png;
  return (
    <ScreenContainer>
      <View style={styles.parent}>
        <IconButton icon="parent" onPress={() => router.push(parentGateHref('extend'))} accessibilityLabel="Khu phụ huynh" />
      </View>
      <View style={styles.center}>
        {mascot ? <ContentImage path={mascot} size={260} accessibilityLabel="Bạn linh vật đang ngủ" /> : null}
        <AppText variant="hero" align="center">
          Nghỉ thôi!
        </AppText>
        <AppText variant="body" color={colors.textMuted} align="center">
          Hết giờ học hôm nay rồi. Mai mình học tiếp nhé!
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  parent: { alignItems: 'flex-end' },
  center: { alignItems: 'center', gap: spacing.md },
});
