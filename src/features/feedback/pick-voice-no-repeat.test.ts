import { pickVoiceNoRepeat } from './pick-voice-no-repeat';

const voices = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('pickVoiceNoRepeat', () => {
  it('never repeats the last pick over many draws', () => {
    let last: string | undefined;
    for (let i = 0; i < 500; i++) {
      const picked = pickVoiceNoRepeat(voices, last)!;
      expect(picked.id).not.toBe(last);
      last = picked.id;
    }
  });

  it('can reach every other voice', () => {
    expect(pickVoiceNoRepeat(voices, 'a', () => 0)?.id).toBe('b');
    expect(pickVoiceNoRepeat(voices, 'a', () => 0.999)?.id).toBe('c');
  });

  it('handles a single voice and an empty set', () => {
    expect(pickVoiceNoRepeat([{ id: 'x' }], 'x')?.id).toBe('x');
    expect(pickVoiceNoRepeat([], undefined)).toBeUndefined();
  });

  it('clamps random() === 1', () => {
    expect(pickVoiceNoRepeat(voices, undefined, () => 1)?.id).toBe('c');
  });
});
