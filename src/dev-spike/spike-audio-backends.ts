/**
 * SPIKE ONLY (delete end of P2). Two audio implementations probed side by side:
 *  - `expo`  : expo-audio (HTMLAudioElement on web)
 *  - `webaudio`: one shared AudioContext, resumed inside user gestures, decodeAudioData
 * Each `play()` resolves when the clip ends and rejects with a readable reason, so the
 * probe panel can mark each GO item pass/fail. Importing this module registers the
 * Web Audio gesture unlock (index.tsx imports it so the home tap unlocks audio).
 */
import { Asset } from 'expo-asset';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

import { diag } from '@/features/diagnostics/diag-log';
import { addUserGestureUnlock } from '@/features/pwa/web-boot';

export type SpikeClip = 'c' | 'letterIs' | 'tap';
export type SpikeBackendName = 'expo' | 'webaudio';

const CLIP_MODULES: Record<SpikeClip, number> = {
  c: require('../../assets/audio/letters/c.mp3'),
  letterIs: require('../../assets/audio/prompts/letter-is.mp3'),
  tap: require('../../assets/audio/sfx/tap.mp3'),
};
const PLAY_TIMEOUT_MS = 10_000;

setAudioModeAsync({ playsInSilentMode: true }).catch((e: unknown) => diag('setAudioMode failed', e));

// ---------------------------------------------------------------- expo-audio
const expoPlayers = new Map<SpikeClip, AudioPlayer>();

function playWithExpoAudio(clip: SpikeClip): Promise<void> {
  let player = expoPlayers.get(clip);
  if (!player) {
    player = createAudioPlayer(CLIP_MODULES[clip]);
    expoPlayers.set(clip, player);
  }
  const p = player;
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error('timeout (no end event)')), PLAY_TIMEOUT_MS);
    const sub = p.addListener('playbackStatusUpdate', (status) => {
      if (status.error) finish(new Error(String(status.error)));
      else if (status.didJustFinish) finish();
    });
    function finish(error?: Error) {
      clearTimeout(timer);
      sub.remove();
      if (error) reject(error);
      else resolve();
    }
    p.seekTo(0).then(() => p.play(), (e: unknown) => finish(e instanceof Error ? e : new Error(String(e))));
  });
}

// ---------------------------------------------------------------- Web Audio
type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
let audioContext: AudioContext | undefined;
const decoded = new Map<SpikeClip, Promise<AudioBuffer>>();

function getAudioContext(): AudioContext | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!Ctor) return undefined;
  audioContext ??= new Ctor();
  return audioContext;
}

/** Runs inside every user gesture: resume + play a 1-frame silent buffer (old iOS unlock). */
function unlockWebAudio(): void {
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'running') return;
  const silent = ctx.createBufferSource();
  silent.buffer = ctx.createBuffer(1, 1, 22050);
  silent.connect(ctx.destination);
  silent.start(0);
  ctx.resume().then(
    () => diag('webaudio unlocked, state', ctx.state),
    (e: unknown) => diag('webaudio resume failed', e),
  );
}
addUserGestureUnlock(unlockWebAudio);

function decodeClip(ctx: AudioContext, clip: SpikeClip): Promise<AudioBuffer> {
  let pending = decoded.get(clip);
  if (!pending) {
    const uri = Asset.fromModule(CLIP_MODULES[clip]).uri;
    pending = fetch(uri)
      .then((res) => {
        if (!res.ok) throw new Error(`fetch ${res.status} ${uri}`);
        return res.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data));
    pending.catch(() => decoded.delete(clip)); // allow retry after a failed fetch
    decoded.set(clip, pending);
  }
  return pending;
}

async function playWithWebAudio(clip: SpikeClip): Promise<void> {
  const ctx = getAudioContext();
  if (!ctx) throw new Error('Web Audio not available on this platform');
  if (ctx.state !== 'running') await ctx.resume().catch(() => undefined);
  if (ctx.state !== 'running') throw new Error(`AudioContext state=${ctx.state} (needs a tap)`);
  const buffer = await decodeClip(ctx, clip);
  await new Promise<void>((resolve) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => resolve();
    source.start();
  });
}

// ---------------------------------------------------------------- public
export function playSpikeClip(backend: SpikeBackendName, clip: SpikeClip): Promise<void> {
  return backend === 'expo' ? playWithExpoAudio(clip) : playWithWebAudio(clip);
}

/** Warm decode/fetch so timing tests (b–d) measure playback, not network. */
export function preloadSpikeClips(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  (Object.keys(CLIP_MODULES) as SpikeClip[]).forEach((clip) => {
    decodeClip(ctx, clip).catch((e: unknown) => diag('webaudio preload failed', clip, e));
  });
}

export function getWebAudioState(): string {
  return audioContext?.state ?? 'not created';
}
