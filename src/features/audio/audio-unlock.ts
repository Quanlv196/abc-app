/**
 * Native: no gesture unlock needed; `unlock()` only ensures the audio mode
 * (plays in silent mode). Web counterpart: `audio-unlock.web.ts`.
 */
import { audioPlayer } from './audio-player-service';

export function installAudioUnlock(): void {
  audioPlayer.unlock();
}

export function unlockAudioNow(): void {
  audioPlayer.unlock();
}
