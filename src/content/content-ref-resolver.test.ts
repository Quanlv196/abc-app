import { assetRegistry } from './asset-registry.generated';
import { getLetter, getNumber } from './content-loader';
import { resolveAudioRef, resolveAudioRefs } from './content-ref-resolver';

const P1_PROMPTS = ['welcome', 'who-is-learning', 'home-question', 'letter-is', 'number-is', 'tap-speaker', 'count-together'];

describe('content ref resolver (screens 01–07)', () => {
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

  it('returns undefined for unknown refs and drops them from sequences', () => {
    expect(resolveAudioRef('prompts.missing')).toBeUndefined();
    expect(resolveAudioRef('garbage')).toBeUndefined();
    expect(resolveAudioRef('item.audio')).toBeUndefined();
    expect(resolveAudioRefs(['prompts.letter-is', 'nope.x'])).toHaveLength(1);
  });
});
