/**
 * Hydration status of the progress store (NOT persisted).
 *  hydrating → ready            normal path
 *  hydrating → recovery         stored data unreadable (raw copy saved to backupKey)
 *  hydrating → timeout          no answer within the gate timeout (may still become ready)
 *  ready + newerVersion         data written by a newer app → read-only + "update app"
 */
import { create } from 'zustand';

export type HydrationPhase = 'hydrating' | 'ready' | 'recovery' | 'timeout';

export interface HydrationStatus {
  phase: HydrationPhase;
  newerVersion: boolean;
  errorMessage: string | null;
  backupKey: string | null;
}

export const useHydrationStatus = create<HydrationStatus>(() => ({
  phase: 'hydrating',
  newerVersion: false,
  errorMessage: null,
  backupKey: null,
}));

export function setHydrationStatus(patch: Partial<HydrationStatus>): void {
  useHydrationStatus.setState(patch);
}
