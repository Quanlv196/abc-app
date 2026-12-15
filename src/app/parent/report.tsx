/**
 * Screen 11 — Báo cáo phụ huynh (Figma `8:277`): progress of the active child, settings,
 * profiles, backup, app state. `?view=manage` (from "Chọn bé") leaves the child's part out.
 * Only with a parent session; every touch here keeps it open while it lasts.
 */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { parentGateHref } from '@/features/parent-gate/parent-gate-next';
import { renewParentSession, useParentSession } from '@/features/parent-gate/parent-session-store';
import { BackupPanel } from '@/features/parent-report/backup-panel';
import { DeviceStatusCard } from '@/features/parent-report/device-status-card';
import { ProfileManager } from '@/features/parent-report/profile-manager';
import { ProgressOverview } from '@/features/parent-report/progress-overview';
import { SettingsSection } from '@/features/parent-report/settings-section';
import { useActiveProfile } from '@/features/progress/progress-store';
import { useNow } from '@/lib/use-now';

const SESSION_CHECK_MS = 5_000;

export default function ParentReportScreen() {
  const { view } = useLocalSearchParams();
  const activeProfile = useActiveProfile();
  const child = view === 'manage' ? undefined : activeProfile;
  const sessionUntil = useParentSession((s) => s.until);
  const { now } = useNow(SESSION_CHECK_MS);
  useScreenAudio();
  if (now >= sessionUntil) return <Redirect href={parentGateHref(view === 'manage' ? 'manage' : 'report')} />;

  return (
    <View style={styles.fill} onTouchStart={() => renewParentSession()}>
      <ScreenContainer>
        <ScreenHeader title={child ? `Tiến độ của ${child.name}` : 'Khu phụ huynh'} right={null} />
        {child ? <ProgressOverview profile={child} /> : null}
        <SettingsSection />
        <ProfileManager />
        <BackupPanel />
        <DeviceStatusCard />
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
