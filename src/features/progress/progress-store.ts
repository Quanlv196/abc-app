/**
 * Progress store: zustand + persist over guarded AsyncStorage (key `abc-progress`, v1).
 *
 * Data-loss rules (Critical):
 *  - Hydrate/parse/migrate error → copy the raw string to `abc-progress.backup.<ts>`,
 *    switch storage to read-only, show the recovery screen. NEVER create a default
 *    profile after an error.
 *  - Default "Bé" profile ONLY when storage was truly empty (fresh install).
 *  - Stored version > current → read-only mode ("Cần cập nhật app").
 *  - Every hydrate: normalizeRoot (deep defaults) + sanitizeProgress (drop stale ids).
 */
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { diag } from '@/features/diagnostics/diag-log';
import { ackAllCelebrations, ackCelebration, markStickersSeen } from '@/features/rewards/celebration-queue';

import { applyGameResult, type GameResult } from './apply-game-result';
import { applyLessonResult, type LessonResult } from './apply-lesson-result';
import {
  backupRawValue,
  guardedStorage,
  isStorageReadOnly,
  setStorageReadOnly,
  wasLastReadEmpty,
} from './guarded-progress-storage';
import { normalizeRoot } from './normalize-profile';
import {
  createFreshInstallRoot,
  createProfile,
  recordConfusion,
  recordItemAttempt,
  selectProfile,
  updateActiveProfile,
} from './progress-actions';
import { createEmptyRoot } from './progress-defaults';
import { setHydrationStatus } from './progress-hydration-status';
import { PROGRESS_STORAGE_KEY, PROGRESS_VERSION, type ProfileProgress, type ProgressRoot } from './progress-types';
import { sanitizeProgress } from './sanitize-progress';

export interface ProgressActions {
  addProfile(name?: string): void;
  selectProfile(profileId: string): void;
  recordItemAttempt(itemId: string, correct: boolean): void;
  /** A wrong pick in a game: asked for `target`, the child touched `picked`. */
  recordConfusion(target: string, picked: string): void;
  /** Save a finished lesson (idempotent per `sessionId`). */
  applyLessonResult(result: LessonResult): void;
  /** Add the stars of a finished game (idempotent per `sessionId`). */
  applyGameResult(result: GameResult): void;
  /** The child has seen the celebration of this sticker (harmless when repeated). */
  ackCelebration(stickerId: string): void;
  /** "Nhận tất cả": no sticker waits for its celebration any more. */
  ackAllCelebrations(): void;
  /** The child has left the album: no sticker is "new" any more. */
  markStickersSeen(): void;
  /** Run a pure reducer of `progress-actions` (parent area, usage timer). */
  update(reducer: (root: ProgressRoot) => ProgressRoot): void;
  /** Replace all data without waiting for the disk. Restoring a copy: `replaceAllSaved`. Clears read-only. */
  replaceAll(root: ProgressRoot): void;
}

export type ProgressState = ProgressRoot & ProgressActions;

export function newProfileId(): string {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Strip actions → plain persisted data. */
export function toRoot(state: ProgressState): ProgressRoot {
  const { activeProfileId, profiles, settings, device, appliedSessions, parentGate, lastBackupAt } = state;
  return { activeProfileId, profiles, settings, device, appliedSessions, parentGate, lastBackupAt };
}

/**
 * Normalize stored data, but REFUSE lossy results: valid JSON with a broken shape (not an
 * object, no profiles array, or profiles dropped by normalize) must not silently become
 * an empty root that the next write would persist over the original.
 * `undefined` = nothing stored (fresh install) → empty root.
 */
export function normalizeOrThrow(persisted: unknown): ProgressRoot {
  if (persisted === undefined) {
    // zustand passes undefined both for "nothing stored" and for a stored blob without a
    // readable `state` (null, envelope without state, bare root) — only the first is fresh.
    if (wasLastReadEmpty()) return normalizeRoot(undefined);
    throw new Error('stored progress has no readable state');
  }
  const raw = persisted as { profiles?: unknown } | null;
  if (typeof raw !== 'object' || raw === null || !Array.isArray(raw.profiles)) {
    throw new Error('stored progress has an unexpected shape');
  }
  const root = normalizeRoot(persisted);
  if (root.profiles.length < raw.profiles.length) {
    throw new Error(`stored progress: ${raw.profiles.length - root.profiles.length} profile(s) unreadable`);
  }
  return root;
}

async function handleHydrateError(error: unknown): Promise<void> {
  setStorageReadOnly(true); // before anything else: protect the stored blob
  const message = error instanceof Error ? error.message : String(error);
  diag('progress hydrate failed', message);
  let backupKey: string | null = null;
  try {
    backupKey = await backupRawValue(PROGRESS_STORAGE_KEY);
  } catch (e) {
    diag('progress raw backup failed', e);
  }
  setHydrationStatus({ phase: 'recovery', errorMessage: message, backupKey });
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => {
      const apply = (fn: (root: ProgressRoot) => ProgressRoot) => {
        const before = toRoot(get());
        const after = fn(before);
        if (after !== before) set(after);
      };
      return {
        ...createEmptyRoot(),
        addProfile: (name) => apply((r) => createProfile(r, { profileId: newProfileId(), name, now: new Date().toISOString() })),
        selectProfile: (id) => apply((r) => selectProfile(r, id)),
        recordItemAttempt: (itemId, correct) => apply((r) => recordItemAttempt(r, itemId, correct)),
        recordConfusion: (target, picked) => apply((r) => recordConfusion(r, target, picked)),
        applyLessonResult: (result) => apply((r) => applyLessonResult(r, result)),
        applyGameResult: (result) => apply((r) => applyGameResult(r, result)),
        ackCelebration: (id) => apply((r) => updateActiveProfile(r, (p) => ackCelebration(p, id))),
        ackAllCelebrations: () => apply((r) => updateActiveProfile(r, ackAllCelebrations)),
        markStickersSeen: () => apply((r) => updateActiveProfile(r, markStickersSeen)),
        update: apply,
        replaceAll: (root) => {
          setStorageReadOnly(false);
          set(sanitizeProgress(normalizeRoot(root)));
          setHydrationStatus({ phase: 'ready', newerVersion: false, errorMessage: null });
        },
      };
    },
    {
      name: PROGRESS_STORAGE_KEY,
      version: PROGRESS_VERSION,
      // Static web export renders in Node (no window/localStorage): never hydrate there.
      skipHydration: Platform.OS === 'web' && typeof window === 'undefined',
      storage: createJSONStorage(() => guardedStorage),
      partialize: (state) => toRoot(state),
      migrate: (persisted, version) => {
        if (version > PROGRESS_VERSION) {
          setStorageReadOnly(true);
          setHydrationStatus({ newerVersion: true });
          diag('progress written by newer app', version);
        }
        return persisted as ProgressState; // v2+ migrations go here when the shape changes
      },
      // Throwing here routes to onRehydrateStorage(error) → backup + read-only + recovery.
      // Newer-version data (already read-only) is shown leniently, never written back.
      merge: (persisted, current) => ({
        ...current,
        ...sanitizeProgress(isStorageReadOnly() ? normalizeRoot(persisted) : normalizeOrThrow(persisted)),
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) {
          void handleHydrateError(error ?? new Error('no state after hydrate'));
          return;
        }
        if (wasLastReadEmpty() && !isStorageReadOnly()) {
          state.replaceAll(createFreshInstallRoot(newProfileId(), new Date().toISOString()));
          diag('progress fresh install: default profile created');
        }
        setHydrationStatus({ phase: 'ready' });
      },
    },
  ),
);

export function useActiveProfile(): ProfileProgress | undefined {
  return useProgressStore((s) => s.profiles.find((p) => p.profileId === s.activeProfileId));
}
