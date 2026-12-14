/**
 * Web audio lifecycle:
 *  - re-unlock inside EVERY user gesture (Safari suspends the AudioContext after
 *    backgrounding/idle) via web-boot's capture-phase gesture listeners;
 *  - stop everything when the app goes to the background (no half sentence resuming
 *    when the child comes back).
 */
import { addUserGestureUnlock } from '@/features/pwa/web-boot';

import { APP_SOUNDS } from './app-sound-assets';
import { audioPlayer } from './audio-player-service';

let installed = false;

export function installAudioUnlock(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  audioPlayer.preload([APP_SOUNDS.tap]); // decoded before the first press → no first-tap delay
  addUserGestureUnlock(() => audioPlayer.unlock());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') audioPlayer.stopAll();
  });
  window.addEventListener('pagehide', () => audioPlayer.stopAll());
}

/** Call directly inside a press handler (e.g. screen 01 "Bắt đầu") for an immediate unlock. */
export function unlockAudioNow(): void {
  audioPlayer.unlock();
}
