/**
 * Counts the time spent in the child area: only while `running` (a child screen is on top)
 * and the app is in the foreground. Saved every ~15 s, when the app is hidden, and on leaving.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { localDateKey } from '@/features/progress/local-date-key';
import { addUsageSeconds } from '@/features/progress/progress-actions';
import { useProgressStore } from '@/features/progress/progress-store';

import { createUsageTracker } from './daily-usage-tracker';

const TICK_MS = 5_000;

const save = (seconds: number) => useProgressStore.getState().update((root) => addUsageSeconds(root, localDateKey(), seconds));

export function useChildSessionTimer(running: boolean): void {
  useEffect(() => {
    if (!running) return;
    const tracker = createUsageTracker(save);
    if (AppState.currentState !== 'background') tracker.resume(Date.now());
    const timer = setInterval(() => tracker.tick(Date.now()), TICK_MS);
    const subscription = AppState.addEventListener('change', (status) =>
      status === 'active' ? tracker.resume(Date.now()) : tracker.pause(Date.now()),
    );
    return () => {
      clearInterval(timer);
      subscription.remove();
      tracker.pause(Date.now());
    };
  }, [running]);
}
