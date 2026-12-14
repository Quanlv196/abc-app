/**
 * Child area layout: requires an active profile, else back to the profile picker (02).
 */
import { Redirect, Stack } from 'expo-router';

import { colors } from '@/design-system/tokens';
import { useActiveProfile } from '@/features/progress/progress-store';

export default function ChildLayout() {
  const profile = useActiveProfile();
  if (!profile) return <Redirect href="/profiles" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgCream } }} />;
}
