/**
 * Channel logic tests with a fake backend (interface level): latest-wins voice,
 * generation token on stopAll, runLater cancellation, needsUnlock on refusal.
 */
import type { AudioBackend } from './audio-backend-types';
import { createAudioPlayerService } from './create-audio-player-service';

jest.mock('@/features/diagnostics/diag-log', () => ({ diag: jest.fn() }));

/** Fake backend: each exclusive clip stays "playing" until `finish()` or stopExclusive. */
function fakeBackend() {
  const played: string[] = [];
  const sfx: string[] = [];
  let finishCurrent: (() => void) | undefined;
  let refuse = false;
  const backend: AudioBackend = {
    playOneShot: jest.fn(async (file: string) => {
      if (refuse) throw new Error('refused');
      sfx.push(file);
    }),
    playExclusive: jest.fn(
      (file: string) =>
        new Promise<void>((resolve, reject) => {
          if (refuse) return reject(new Error('refused'));
          played.push(file);
          finishCurrent = resolve;
        }),
    ),
    stopExclusive: jest.fn(() => finishCurrent?.()),
    preload: jest.fn(),
    unlock: jest.fn(),
  };
  return {
    backend,
    played,
    sfx,
    finish: () => finishCurrent?.(),
    setRefuse: (v: boolean) => {
      refuse = v;
    },
  };
}

const flush = () => new Promise((r) => setImmediate(r));
const clips = (...files: string[]) => files.map((file) => ({ file }));

describe('audio player service', () => {
  it('plays a voice sequence in order and reports done', async () => {
    const f = fakeBackend();
    const audio = createAudioPlayerService(f.backend);
    const result = audio.playVoice(clips('a', 'b'));
    await flush();
    expect(audio.isVoiceBusy()).toBe(true);
    f.finish();
    await flush();
    f.finish();
    await expect(result).resolves.toBe('done');
    expect(f.played).toEqual(['a', 'b']);
    expect(audio.isVoiceBusy()).toBe(false);
  });

  it('latest-wins: a new voice cancels the running sequence', async () => {
    const f = fakeBackend();
    const audio = createAudioPlayerService(f.backend);
    const first = audio.playVoice(clips('a', 'b'));
    await flush();
    const second = audio.playVoice(clips('c'));
    await expect(first).resolves.toBe('cancelled');
    await flush();
    f.finish();
    await expect(second).resolves.toBe('done');
    expect(f.played).toEqual(['a', 'c']); // 'b' never started
  });

  it('stopAll cancels the sequence during a gap and nothing plays later', async () => {
    jest.useFakeTimers();
    const f = fakeBackend();
    const audio = createAudioPlayerService(f.backend);
    const result = audio.playVoice(clips('a', 'b'), 500);
    await Promise.resolve();
    f.finish();
    await Promise.resolve();
    audio.stopAll(); // while waiting for the gap
    await expect(result).resolves.toBe('cancelled');
    jest.advanceTimersByTime(1000);
    expect(f.played).toEqual(['a']);
    jest.useRealTimers();
  });

  it('runLater is skipped after stopAll (generation token)', () => {
    jest.useFakeTimers();
    const audio = createAudioPlayerService(fakeBackend().backend);
    const kept = jest.fn();
    const dropped = jest.fn();
    audio.runLater(250, dropped);
    audio.stopAll();
    audio.runLater(250, kept);
    jest.advanceTimersByTime(300);
    return Promise.resolve().then(() => {
      expect(dropped).not.toHaveBeenCalled();
      expect(kept).toHaveBeenCalledTimes(1);
      jest.useRealTimers();
    });
  });

  it('marks needsUnlock when playback is refused; unlock clears it', async () => {
    const f = fakeBackend();
    const audio = createAudioPlayerService(f.backend);
    f.setRefuse(true);
    await expect(audio.playVoice(clips('a'))).resolves.toBe('failed');
    expect(audio.needsUnlock()).toBe(true);
    audio.unlock();
    expect(audio.needsUnlock()).toBe(false);
    expect(f.backend.unlock).toHaveBeenCalled();
    audio.playSfx('tap');
    await flush();
    expect(audio.needsUnlock()).toBe(true);
  });

  it('screen ownership: old screen blur after new screen focus does not stop new audio', async () => {
    const f = fakeBackend();
    const audio = createAudioPlayerService(f.backend);
    const oldOwner = audio.claim(); // screen A focus
    const newOwner = audio.claim(); // screen B focus (push) — before A blurs
    const intro = audio.playVoice(clips('b-intro'));
    await flush();
    audio.releaseIfOwner(oldOwner); // screen A blur: must be a no-op
    expect(audio.isVoiceBusy()).toBe(true);
    f.finish();
    await expect(intro).resolves.toBe('done');
    const late = audio.playVoice(clips('x'));
    await flush();
    audio.releaseIfOwner(newOwner); // screen B blur: stops its own audio
    await expect(late).resolves.toBe('cancelled');
  });

  it('ownership survives an unrelated stopAll (e.g. app backgrounded)', async () => {
    const f = fakeBackend();
    const audio = createAudioPlayerService(f.backend);
    const owner = audio.claim();
    audio.stopAll(); // visibility hidden
    const voice = audio.playVoice(clips('a'));
    await flush();
    audio.releaseIfOwner(owner); // blur to a screen that does not claim → must still stop
    await expect(voice).resolves.toBe('cancelled');
  });

  it('a feedback sfx still loading when the screen is left never plays; a tap sound does', () => {
    const starts: { file: string; isCurrent: () => boolean }[] = [];
    const backend: AudioBackend = {
      ...fakeBackend().backend,
      playOneShot: async (file, isCurrent = () => true) => void starts.push({ file, isCurrent }),
    };
    const audio = createAudioPlayerService(backend);
    audio.playSfx('tap');
    audio.playSfx('star', { screenBound: true });
    expect(starts.map((s) => s.isCurrent())).toEqual([true, true]);
    audio.claim(); // the next screen opens before either has loaded
    expect(starts.map((s) => [s.file, s.isCurrent()])).toEqual([['tap', true], ['star', false]]);
  });

  it('sfx overlaps a running voice without cancelling it', async () => {
    const f = fakeBackend();
    const audio = createAudioPlayerService(f.backend);
    const voice = audio.playVoice(clips('a'));
    await flush();
    audio.playSfx('tap');
    await flush();
    expect(f.sfx).toEqual(['tap']);
    expect(audio.isVoiceBusy()).toBe(true);
    f.finish();
    await expect(voice).resolves.toBe('done');
  });
});
