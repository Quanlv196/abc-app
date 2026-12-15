/**
 * Native audio backend (Expo Go / native builds) on expo-audio.
 * - sfx: one player per sfx file (bounded set of ~10), restarted from 0 each play.
 * - voice: a single reusable player; `replace()` the source per clip.
 * Best-effort: the child uses the PWA; native is for development.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { diag } from '@/features/diagnostics/diag-log';

import { getAudioModule } from './app-sound-assets';
import type { AudioBackend } from './audio-backend-types';

const END_GUARD_MS = 15_000; // resolve even if the end event never arrives

function moduleOf(file: string): number {
  const id = getAudioModule(file);
  if (id === undefined) throw new Error(`asset not registered: ${file}`);
  return id;
}

export function createExpoAudioBackend(): AudioBackend {
  const sfxPlayers = new Map<string, AudioPlayer>();
  let voicePlayer: AudioPlayer | undefined;
  let finishVoice: (() => void) | undefined;
  let modeSet = false;

  function ensureMode(): void {
    if (modeSet) return;
    modeSet = true;
    setAudioModeAsync({ playsInSilentMode: true }).catch((e: unknown) => diag('setAudioMode failed', e));
  }

  return {
    async playOneShot(file, isCurrent = () => true) {
      ensureMode();
      let player = sfxPlayers.get(file);
      if (!player) {
        player = createAudioPlayer(moduleOf(file));
        sfxPlayers.set(file, player);
      }
      await player.seekTo(0);
      if (isCurrent()) player.play();
    },

    playExclusive(file) {
      ensureMode();
      return new Promise<void>((resolve, reject) => {
        let source: number;
        try {
          source = moduleOf(file);
        } catch (e) {
          reject(e);
          return;
        }
        voicePlayer ??= createAudioPlayer(null);
        const player = voicePlayer;
        const guard = setTimeout(() => done(), END_GUARD_MS);
        const sub = player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) done();
        });
        function done() {
          clearTimeout(guard);
          sub.remove();
          if (finishVoice === done) finishVoice = undefined;
          resolve();
        }
        finishVoice = done;
        player.replace(source);
        player.play();
      });
    },

    stopExclusive() {
      voicePlayer?.pause();
      finishVoice?.();
    },

    preload() {
      // expo-audio loads on demand; nothing to warm natively.
    },

    unlock() {
      ensureMode();
    },
  };
}
