/**
 * Web/PWA audio backend: ONE shared AudioContext, clips fetched + decoded once into
 * AudioBuffers (cache keyed by asset path; bounded by the content set, no LRU needed).
 * Chosen over HTMLAudio for Safari iPad: plays from timers after unlock, overlaps sfx
 * with voice, and resumes after backgrounding via the per-gesture `unlock()`.
 * Imported only by `audio-player-service.web.ts`.
 */
import { Asset } from 'expo-asset';

import { diag } from '@/features/diagnostics/diag-log';

import { getAudioModule } from './app-sound-assets';
import type { AudioBackend } from './audio-backend-types';

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

const RESUME_TIMEOUT_MS = 300;

export function createWebAudioBackend(): AudioBackend {
  let ctx: AudioContext | undefined;
  const buffers = new Map<string, Promise<AudioBuffer>>();
  let exclusive: { source?: AudioBufferSourceNode; done: () => void } | undefined;
  let exclusiveToken = 0;

  function context(): AudioContext {
    if (ctx) return ctx;
    const Ctor = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as WebkitWindow).webkitAudioContext);
    if (!Ctor) throw new Error('Web Audio unavailable');
    ctx = new Ctor();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && ctx?.state !== 'running') ctx?.resume().catch(() => undefined);
    });
    return ctx;
  }

  function decode(file: string): Promise<AudioBuffer> {
    let pending = buffers.get(file);
    if (!pending) {
      const moduleId = getAudioModule(file);
      if (moduleId === undefined) return Promise.reject(new Error(`asset not registered: ${file}`));
      const uri = Asset.fromModule(moduleId).uri;
      pending = fetch(uri)
        .then((res) => {
          if (!res.ok) throw new Error(`fetch ${res.status} ${uri}`);
          return res.arrayBuffer();
        })
        .then((data) => context().decodeAudioData(data));
      pending.catch(() => buffers.delete(file)); // allow retry after a failed fetch/decode
      buffers.set(file, pending);
    }
    return pending;
  }

  /** Safari may leave `resume()` pending forever outside a gesture → cap the wait. */
  async function runningContext(): Promise<AudioContext> {
    const c = context();
    if (c.state !== 'running') {
      await Promise.race([c.resume().catch(() => undefined), new Promise((r) => setTimeout(r, RESUME_TIMEOUT_MS))]);
    }
    if (c.state !== 'running') throw new Error(`AudioContext ${c.state} (needs a tap)`);
    return c;
  }

  function start(c: AudioContext, buffer: AudioBuffer): AudioBufferSourceNode {
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.connect(c.destination);
    source.start();
    return source;
  }

  return {
    async playOneShot(file, isCurrent = () => true) {
      // Wait briefly for a resume started by the same tap (first tap after cold start /
      // background); after the cap the sfx is dropped, never queued to burst out later.
      const c = await runningContext();
      const buffer = await decode(file);
      if (c.state === 'running' && isCurrent()) start(c, buffer);
    },

    playExclusive(file) {
      const token = ++exclusiveToken;
      return new Promise<void>((resolve, reject) => {
        exclusive = { done: resolve };
        (async () => {
          const c = await runningContext();
          const buffer = await decode(file);
          if (token !== exclusiveToken) return resolve(); // stopped while loading → never start
          const source = start(c, buffer);
          exclusive = { source, done: resolve };
          source.onended = () => resolve();
        })().catch(reject);
      });
    },

    stopExclusive() {
      exclusiveToken++;
      const current = exclusive;
      exclusive = undefined;
      if (!current) return;
      try {
        current.source?.stop();
      } catch {
        // already stopped
      }
      current.done();
    },

    preload(files) {
      files.forEach((f) => decode(f).catch((e: unknown) => diag('audio preload failed', f, e)));
    },

    unlock() {
      let c: AudioContext;
      try {
        c = context();
      } catch {
        return;
      }
      if (c.state === 'running') return;
      // Old iOS needs a sound started inside the gesture: play a 1-frame silent buffer.
      const silent = c.createBufferSource();
      silent.buffer = c.createBuffer(1, 1, 22050);
      silent.connect(c.destination);
      silent.start(0);
      c.resume().then(
        () => diag('webaudio unlocked'),
        (e: unknown) => diag('webaudio resume failed', e),
      );
    },
  };
}
