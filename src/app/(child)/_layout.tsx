/**
 * Child area layout: requires an active profile, else back to the profile picker (02).
 * While a child screen is on top it counts the daily usage, ends the parent session, and
 * opens "Nghỉ thôi" when the time is up (a running lesson or game may finish first).
 */
import { Redirect, Stack, useIsFocused, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { colors } from '@/design-system/tokens';
import { revokeParentSession } from '@/features/parent-gate/parent-session-store';
import { useProgressStore } from '@/features/progress/progress-store';
import { isActivityPath, mustRestNow } from '@/features/session-timer/daily-usage-tracker';
import { useChildSessionTimer } from '@/features/session-timer/use-child-session-timer';
import { useDateKey } from '@/features/session-timer/use-date-key';

export default function ChildLayout() {
  const focused = useIsFocused();
  const inActivity = isActivityPath(usePathname());
  const dateKey = useDateKey();
  const hasProfile = useProgressStore((s) => s.profiles.some((p) => p.profileId === s.activeProfileId));
  const mustRest = useProgressStore((s) => mustRestNow(s, dateKey, inActivity));
  useChildSessionTimer(focused && hasProfile && !mustRest);

  useEffect(() => {
    if (focused) revokeParentSession();
  }, [focused]);

  if (!hasProfile) return <Redirect href="/profiles" />;
  if (focused && mustRest) return <Redirect href="/rest" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgCream } }} />;
}
