/**
 * Web-only guard: the app must run as the installed PWA (opened from the Home Screen
 * icon), because progress is stored per-origin in THAT app's storage. In a normal tab we
 * show install instructions instead. Exempt: dev server (`__DEV__`) and `?debug=1` (QA).
 * Native: always passes through.
 * useSyncExternalStore with a 'pending' SERVER snapshot: static HTML and the first
 * hydration render are identical (nothing), then the client decision applies.
 */
import { useSyncExternalStore, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { diag, isDebugEnabled } from '@/features/diagnostics/diag-log';

import { OpenFromHomeScreenScreen } from './open-from-home-screen-screen';

type Decision = 'pending' | 'allow' | 'block';

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

let decided: Decision | undefined;

/** Decided once per page load (launch mode cannot change without a reload). */
function getDecision(): Decision {
  if (decided) return decided;
  if (Platform.OS !== 'web') return (decided = 'allow');
  const allow = __DEV__ || isDebugEnabled() || isRunningStandalone();
  if (!allow) diag('standalone guard: opened in a browser tab');
  return (decided = allow ? 'allow' : 'block');
}

const subscribe = () => () => {};
const getServerDecision = (): Decision => 'pending';

export function StandaloneGuard({ children }: { children: ReactNode }) {
  const decision = useSyncExternalStore(subscribe, getDecision, getServerDecision);
  if (decision === 'pending') return null;
  if (decision === 'block') return <OpenFromHomeScreenScreen />;
  return <>{children}</>;
}
