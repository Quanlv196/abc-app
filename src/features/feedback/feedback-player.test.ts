import AsyncStorage from '@react-native-async-storage/async-storage';

import { getFeedback } from '@/content/content-loader';
import { audioPlayer } from '@/features/audio/audio-player-service';
import { createFreshInstallRoot, updateSettings } from '@/features/progress/progress-actions';
import { useProgressStore } from '@/features/progress/progress-store';

import {
  playBedtime,
  playFeedback,
  playFeedbackRef,
  playFeedbackSfxOnly,
  playFeedbackWithVoice,
  playLessonDone,
  playTapSfx,
} from './feedback-player';

// Audio hardware is the only mocked part; the sfx switch, voice picking and content are real.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/features/audio/audio-player-service', () => ({
  audioPlayer: {
    playSfx: jest.fn(),
    playVoice: jest.fn(() => Promise.resolve()),
    runLater: jest.fn((_ms: number, run: () => void) => run()),
    preload: jest.fn(),
  },
}));

const player = jest.mocked(audioPlayer);

const setSfx = (sfxEnabled: boolean) =>
  useProgressStore.getState().update((root) => updateSettings(root, { sfxEnabled }));

/** Files of the clips passed to the n-th playVoice call. */
const spokenFiles = (call = 0) => (player.playVoice.mock.calls[call]![0] as unknown as { file: string }[]).map((c) => c.file);

const sfxFiles = (setName: string) => {
  const feedback = getFeedback();
  return feedback.sets[setName]!.sfx!.map((key) => feedback.sfx[key]!.file);
};

beforeEach(async () => {
  await AsyncStorage.clear();
  useProgressStore.getState().replaceAll(createFreshInstallRoot('p-sfx', '2026-12-15T08:00:00.000Z'));
  jest.clearAllMocks();
});

describe('sfx switch (settings.sfxEnabled)', () => {
  it('off: a feedback set plays no sound effect but still speaks one of its voices', () => {
    setSfx(false);
    const spoken = playFeedback('correct');
    expect(player.playSfx).not.toHaveBeenCalled();
    expect(player.playVoice).toHaveBeenCalledTimes(1);
    const voiceFiles = (getFeedback().sets.correct!.voices ?? []).map((v) => v.file);
    expect(voiceFiles).toEqual(expect.arrayContaining([spokenFiles()[0]]));
    expect(spokenFiles()).toHaveLength(1);
    expect(spoken).toBeGreaterThan(0);
  });

  it('on: every sfx of the set plays, and the voice waits the configured delay', () => {
    setSfx(true);
    playFeedback('correct');
    expect(player.playSfx.mock.calls.map(([file]) => file)).toEqual(sfxFiles('correct'));
    expect(player.runLater).toHaveBeenCalledWith(getFeedback().rules.voiceDelayMs, expect.any(Function));
    expect(player.playVoice).toHaveBeenCalledTimes(1);
  });

  it('off: a single sfx ref is silent, on: it plays', () => {
    setSfx(false);
    expect(playFeedbackRef('sfx.star')).toBe(0);
    expect(player.playSfx).not.toHaveBeenCalled();
    setSfx(true);
    playFeedbackRef('sfx.star');
    expect(player.playSfx).toHaveBeenCalledTimes(1);
  });

  it('off: the tap sound is silent', () => {
    setSfx(false);
    playTapSfx();
    expect(player.playSfx).not.toHaveBeenCalled();
    setSfx(true);
    playTapSfx();
    expect(player.playSfx).toHaveBeenCalledTimes(1);
  });

  it('off: lesson-done and bedtime keep their spoken part and drop only the effects', () => {
    setSfx(false);
    playLessonDone('3');
    expect(player.playSfx).not.toHaveBeenCalled();
    expect(player.playVoice).toHaveBeenCalledTimes(1);
    expect(spokenFiles().length).toBeGreaterThanOrEqual(2); // "Hoàn thành rồi!" + star count

    jest.clearAllMocks();
    playBedtime();
    expect(player.playSfx).not.toHaveBeenCalled();
    expect(player.playVoice).toHaveBeenCalledTimes(1);
  });
});

describe('voice picking in a set', () => {
  it('never speaks the same voice twice in a row for one set', () => {
    expect(getFeedback().sets.correct!.voices?.length).toBeGreaterThan(1);
    let previous: string | undefined;
    for (let i = 0; i < 40; i++) {
      playFeedback('correct');
      const current = spokenFiles(i)[0];
      expect(current).not.toBe(previous);
      previous = current;
    }
  });

  it('an unknown set plays nothing and reports no spoken time', () => {
    expect(playFeedback('no-such-set')).toBe(0);
    expect(player.playSfx).not.toHaveBeenCalled();
    expect(player.playVoice).not.toHaveBeenCalled();
  });
});

describe('playFeedbackWithVoice (Tìm đồ vật)', () => {
  const sentence = { file: 'assets/audio/shapes/examples/tam-giac--non-la.mp3', duration: 1.8 };

  it("plays the set's sound effects, then the given sentence instead of a praise", () => {
    const spoken = playFeedbackWithVoice('feedback.sets.correct', sentence);
    expect(player.playSfx.mock.calls.map((c) => c[0])).toEqual(sfxFiles('correct'));
    expect(player.playVoice).toHaveBeenCalledTimes(1);
    expect(spokenFiles()).toEqual([sentence.file]);
    expect(spoken).toBe(getFeedback().rules.voiceDelayMs + 1800);
  });

  it('sfx off: still says the sentence', () => {
    setSfx(false);
    playFeedbackWithVoice('feedback.sets.correct', sentence);
    expect(player.playSfx).not.toHaveBeenCalled();
    expect(spokenFiles()).toEqual([sentence.file]);
  });
});

describe('playFeedbackSfxOnly', () => {
  it('a set ref plays each of its sfx in order and no voice', () => {
    playFeedbackSfxOnly('feedback.sets.correct');
    expect(player.playSfx.mock.calls.map((c) => c[0])).toEqual(sfxFiles('correct'));
    expect(player.playVoice).not.toHaveBeenCalled();
    expect(player.runLater).not.toHaveBeenCalled();
  });

  it('a sfx ref plays that single sound effect', () => {
    playFeedbackSfxOnly('sfx.star');
    expect(player.playSfx.mock.calls.map((c) => c[0])).toEqual([getFeedback().sfx.star!.file]);
    expect(player.playVoice).not.toHaveBeenCalled();
  });

  it('sfx switch off: silent', () => {
    setSfx(false);
    playFeedbackSfxOnly('feedback.sets.correct');
    playFeedbackSfxOnly('sfx.star');
    expect(player.playSfx).not.toHaveBeenCalled();
    expect(player.playVoice).not.toHaveBeenCalled();
  });

  it('an unknown set plays nothing', () => {
    playFeedbackSfxOnly('feedback.sets.no-such-set');
    expect(player.playSfx).not.toHaveBeenCalled();
    expect(player.playVoice).not.toHaveBeenCalled();
  });
});
