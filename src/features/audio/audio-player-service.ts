/**
 * App-wide audio service (native: expo-audio backend). Web resolves to
 * `audio-player-service.web.ts` (Web Audio backend) via Metro platform extensions.
 */
import { createAudioPlayerService } from './create-audio-player-service';
import { createExpoAudioBackend } from './expo-audio-backend';

export type { AudioPlayerService, VoiceClip, VoiceResult } from './create-audio-player-service';

export const audioPlayer = createAudioPlayerService(createExpoAudioBackend());
