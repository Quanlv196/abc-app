/**
 * Two-channel audio service (platform-agnostic logic over an AudioBackend):
 *  - sfx   : fire-and-forget one-shots, may overlap each other and the voice.
 *  - voice : exclusive, LATEST-WINS — a new `playVoice` cancels the running sequence.
 *
 * Generation token: `stopAll()` bumps `generation`; every pending timer/sequence step
 * checks it, so nothing plays "late" after the child leaves a screen (ghost audio).
 * A refused play marks `needsUnlock`; the next user gesture calls `unlock()`.
 */
import { diag } from '@/features/diagnostics/diag-log';

import type { AudioBackend } from './audio-backend-types';

export interface VoiceClip {
  file: string;
}

export type VoiceResult = 'done' | 'cancelled' | 'failed';

export interface AudioPlayerService {
  /**
   * `screenBound`: drop the sound if `stopAll()` happens while it is still loading, so
   * feedback never plays over the next screen. Not for tap sounds: the tap that opens a
   * screen must be heard even when it is also the one that wakes the audio up.
   */
  playSfx(file: string, options?: { screenBound?: boolean }): void;
  playVoice(clips: readonly VoiceClip[], gapMs?: number): Promise<VoiceResult>;
  isVoiceBusy(): boolean;
  stopAll(): void;
  preload(files: readonly string[]): void;
  /** Run `fn` after `ms` unless `stopAll()` happens first. */
  runLater(ms: number, fn: () => void): void;
  /**
   * Screen ownership: a focusing screen calls `claim()` (stops everything, returns its
   * owner token); on blur it calls `releaseIfOwner(token)`, which stops audio ONLY if no
   * other screen claimed since. Fixes "new screen focuses before old screen blurs".
   */
  claim(): number;
  releaseIfOwner(owner: number): void;
  needsUnlock(): boolean;
  unlock(): void;
}

export function createAudioPlayerService(backend: AudioBackend): AudioPlayerService {
  let generation = 0;
  let ownerSeq = 0; // screen ownership, independent of stopAll() (background/visibility stops)
  let voiceSeq = 0;
  let voiceBusy = false;
  let unlockNeeded = false;
  /** Pending waits: timer → resolver. `stopAll` clears the timers AND resolves the waits. */
  const timers = new Map<ReturnType<typeof setTimeout>, () => void>();

  function markRefused(what: string, error: unknown): void {
    unlockNeeded = true;
    diag('audio refused', what, error);
  }

  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const t = setTimeout(() => {
        timers.delete(t);
        resolve();
      }, ms);
      timers.set(t, resolve);
    });
  }

  function stopAll(): void {
    generation++;
    voiceSeq++;
    voiceBusy = false;
    const pending = [...timers];
    timers.clear();
    pending.forEach(([t, resolve]) => {
      clearTimeout(t);
      resolve(); // waiters re-check the token and bail out
    });
    backend.stopExclusive();
  }

  return {
    playSfx(file, { screenBound = false } = {}) {
      const gen = generation;
      const isCurrent = () => !screenBound || gen === generation;
      backend.playOneShot(file, isCurrent).catch((e: unknown) => markRefused(file, e));
    },

    async playVoice(clips, gapMs = 0) {
      const seq = ++voiceSeq;
      const gen = generation;
      const current = () => seq === voiceSeq && gen === generation;
      backend.stopExclusive();
      voiceBusy = true;
      try {
        for (let i = 0; i < clips.length; i++) {
          if (i > 0 && gapMs > 0) await wait(gapMs);
          if (!current()) return 'cancelled';
          try {
            await backend.playExclusive(clips[i]!.file);
          } catch (e) {
            markRefused(clips[i]!.file, e);
            return 'failed';
          }
        }
        return current() ? 'done' : 'cancelled';
      } finally {
        if (seq === voiceSeq) voiceBusy = false;
      }
    },

    isVoiceBusy: () => voiceBusy,

    stopAll,

    claim() {
      stopAll();
      return ++ownerSeq;
    },

    releaseIfOwner(owner) {
      if (owner === ownerSeq) stopAll();
    },

    preload: (files) => backend.preload(files),

    runLater(ms, fn) {
      const gen = generation;
      wait(ms).then(() => {
        if (gen === generation) fn();
      });
    },

    needsUnlock: () => unlockNeeded,

    unlock() {
      unlockNeeded = false;
      backend.unlock();
    },
  };
}
