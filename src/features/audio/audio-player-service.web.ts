/**
 * App-wide audio service for web/PWA: Web Audio backend (decision P1 — more reliable
 * than HTMLAudio on Safari iPad for timer-driven playback and sfx+voice overlap).
 */
import { createAudioPlayerService } from './create-audio-player-service';
import { createWebAudioBackend } from './web-audio-backend';

export type { AudioPlayerService, VoiceClip, VoiceResult } from './create-audio-player-service';

export const audioPlayer = createAudioPlayerService(createWebAudioBackend());
