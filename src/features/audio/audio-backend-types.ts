/**
 * Platform audio backend contract. Two implementations:
 *  - `expo-audio-backend.ts` (native, expo-audio)
 *  - `web-audio-backend.ts`  (web/PWA, one shared AudioContext + decoded buffers)
 * All channel/token logic lives in `create-audio-player-service.ts`, not here.
 * `file` is a content asset path ("assets/audio/letters/a.mp3").
 */
export interface AudioBackend {
  /**
   * Start an overlapping one-shot (sfx). Resolves once started; rejects if it cannot play.
   * `isCurrent` is asked right before the sound starts (after resume/fetch/decode): false →
   * resolve without playing.
   */
  playOneShot(file: string, isCurrent?: () => boolean): Promise<void>;
  /**
   * Play one clip on the exclusive voice channel. Resolves when the clip ends OR when
   * `stopExclusive()` is called (including while still loading — it must then not start).
   * Rejects when playback is refused (e.g. Safari suspended context).
   */
  playExclusive(file: string): Promise<void>;
  /** Stop the exclusive channel now; pending `playExclusive` resolves. */
  stopExclusive(): void;
  /** Warm caches (fetch/decode). Best-effort, never throws. */
  preload(files: readonly string[]): void;
  /** Called inside a user gesture to (re)unlock playback. */
  unlock(): void;
}
