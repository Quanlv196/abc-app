/**
 * Screen 02 — Chọn bé (Figma `6:43`): up to 3 profile cards (colour ring + initial,
 * name, stars). Adding/removing profiles lives in the parent area.
 * Edge case: zero profiles (valid data without any) → one explicit "Bắt đầu" button.
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { IconButton } from '@/design-system/components/icon-button';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { ProfileAvatar } from '@/design-system/components/profile-avatar';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { StarCounter } from '@/design-system/components/star-counter';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { parentGateHref } from '@/features/parent-gate/parent-gate-next';
import { revokeParentSession } from '@/features/parent-gate/parent-session-store';
import { useProgressStore } from '@/features/progress/progress-store';

export default function ProfilesScreen() {
  const profiles = useProgressStore((s) => s.profiles);
  const selectProfile = useProgressStore((s) => s.selectProfile);
  const addProfile = useProgressStore((s) => s.addProfile);
  useScreenAudio(() => {
    revokeParentSession(); // back from the parent area
    void speakRefs(['prompts.who-is-learning']);
  });

  const open = (profileId: string) => {
    selectProfile(profileId);
    router.push('/home');
  };

  const startFirst = () => {
    addProfile();
    const first = useProgressStore.getState().profiles[0];
    if (first) open(first.profileId);
  };

  return (
    <ScreenContainer
      footer={
        <AppText variant="parentBody" color={colors.textMuted} align="center">
          Mỗi bé có tiến độ và phần thưởng riêng
        </AppText>
      }
    >
      <View style={styles.topRow}>
        <IconButton icon="parent" onPress={() => router.push(parentGateHref('manage'))} accessibilityLabel="Khu phụ huynh" />
      </View>
      <View style={styles.center}>
        <ContentImage path={MASCOT.happy} size={110} />
        <AppText variant="title" align="center">
          Ai đang học nhỉ?
        </AppText>
      </View>
      <View style={styles.cards}>
        {profiles.map((p) => (
          <PressScalePressable key={p.profileId} onPress={() => open(p.profileId)} accessibilityLabel={`Bé ${p.name}`} style={styles.card}>
            <ProfileAvatar name={p.name} color={p.avatarColor} />
            <AppText variant="button" numberOfLines={1}>
              {p.name}
            </AppText>
            <StarCounter stars={p.totalStars} />
          </PressScalePressable>
        ))}
      </View>
      {profiles.length === 0 ? <AppButton label="Bắt đầu" onPress={startFirst} /> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  center: { alignItems: 'center', gap: spacing.sm },
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.lg, paddingTop: spacing.md },
  card: {
    width: 156,
    minHeight: 200,
    paddingVertical: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
});
