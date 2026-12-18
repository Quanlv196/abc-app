import { assetRegistry } from './asset-registry.generated';
import { getChoiceGames, getFeedback, getItemsOfType, getLetter, getNumber, getShapes, getStickers, getTracing } from './content-loader';
import { resolveAudioRef, resolveAudioRefs } from './content-ref-resolver';

const P1_PROMPTS = ['welcome', 'who-is-learning', 'home-question', 'letter-is', 'number-is', 'tap-speaker', 'count-together'];

describe('content ref resolver (screens 01–09)', () => {
  it.each(P1_PROMPTS)('resolves prompts.%s to a registered asset', (key) => {
    const clip = resolveAudioRef(`prompts.${key}`);
    expect(clip).toBeDefined();
    expect(assetRegistry[clip!.file]).toBeDefined();
  });

  it('resolves sfx.tap', () => {
    expect(resolveAudioRef('sfx.tap')?.file).toBe('assets/audio/sfx/tap.mp3');
  });

  it('resolves item refs for letters and numbers', () => {
    const a = getLetter('letter-a')!;
    expect(resolveAudioRef('item.audio', { item: a })?.file).toBe('assets/audio/letters/a.mp3');
    expect(resolveAudioRef('item.example.audio', { item: a })?.file).toBe('assets/audio/words/cai-ao.mp3');
    const three = getNumber('number-3')!;
    expect(resolveAudioRef('item.audio', { item: three })?.file).toBe('assets/audio/numbers/3.mp3');
    expect(resolveAudioRef('item.example.audio', { item: three })).toBeUndefined();
  });

  it('resolves every voice of every shape, also as item.audio', () => {
    for (const item of getShapes()) {
      const clips = resolveAudioRefs(['item.audio', 'item.nameAudio', 'item.description.audio'], { item });
      expect(clips).toEqual([item.nameAudio, item.nameAudio, item.description.audio]);
      clips.forEach((clip) => expect(assetRegistry[clip.file]).toBeDefined());
    }
    expect(resolveAudioRef('item.nameAudio', { item: getLetter('letter-a')! })).toBeUndefined();
    expect(resolveAudioRef('item.example.audio', { item: getShapes()[0]! })).toBeUndefined();
  });

  it('every game prompt, feedback set and feedback sound exists (screen 08)', () => {
    const { sets, sfx } = getFeedback();
    for (const game of getChoiceGames()) {
      const item = getItemsOfType(game.itemType)[1]!; // [1]: number-0 has no count picture
      const clips = resolveAudioRefs(game.promptSequence, { item });
      expect(clips).toHaveLength(game.promptSequence.length);
      for (const ref of [game.feedback.correct, game.feedback.wrong, 'feedback.sets.thinking']) {
        const set = sets[ref.replace('feedback.sets.', '')]!;
        clips.push(...(set.voices ?? []), ...(set.sfx ?? []).map((key) => sfx[key]!));
      }
      clips.forEach((clip) => expect(assetRegistry[clip.file]).toBeDefined());
    }
    expect(sets.thinking?.idleSeconds).toBe(8);
  });

  it('resolves the tracing prompts and sfx (screen 06)', () => {
    const { prompts, feedback } = getTracing();
    [prompts.letter, prompts.number, 'prompts.trace-shape', feedback.strokeDone, feedback.offPath].forEach((ref) => {
      expect(assetRegistry[resolveAudioRef(ref)!.file]).toBeDefined();
    });
  });

  it('resolves the lesson-complete voices, including star voices without a clip entry (screen 09)', () => {
    const starVoices = getFeedback().sets.lessonDone!.starVoices!;
    expect(Object.keys(starVoices)).toEqual(['1', '2', '3']);
    ['lesson.hoan-thanh', ...Object.values(starVoices)].forEach((id) => {
      expect(assetRegistry[resolveAudioRef(id)!.file]).toBeDefined();
    });
    expect(resolveAudioRef('lesson.ba-sao')?.file).toBe('assets/audio/feedback/ba-sao.mp3');
    expect(resolveAudioRef('lesson.khong-co')).toBeUndefined();
  });

  it('resolves the whole unlock sequence and the milestone voice of every sticker (screen 13)', () => {
    const { sequence, sfx } = getFeedback().sets.stickerUnlock!;
    expect(sequence).toHaveLength(3);
    for (const sticker of getStickers()) {
      const { celebrateVoice } = sticker.unlock;
      const refs = [...sequence!, ...sfx!.map((key) => `sfx.${key}`), ...(celebrateVoice ? [celebrateVoice] : [])];
      const clips = resolveAudioRefs(refs, { sticker });
      expect(clips).toHaveLength(refs.length);
      expect(clips).toContain(sticker.nameAudio);
      clips.forEach((clip) => expect(assetRegistry[clip.file]).toBeDefined());
    }
    expect(resolveAudioRef('sticker.nameAudio')).toBeUndefined(); // no current sticker
    // The only milestone voice that is a prompt, not a feedback voice.
    const shapesBox = getStickers().find((s) => s.id === 'sticker-hop-hinh')!;
    expect(resolveAudioRef(shapesBox.unlock.celebrateVoice!)?.file).toBe('assets/audio/prompts/shapes-done.mp3');
  });

  it('returns undefined for unknown refs and drops them from sequences', () => {
    expect(resolveAudioRef('prompts.missing')).toBeUndefined();
    expect(resolveAudioRef('garbage')).toBeUndefined();
    expect(resolveAudioRef('item.audio')).toBeUndefined();
    expect(resolveAudioRefs(['prompts.letter-is', 'nope.x'])).toHaveLength(1);
  });
});
