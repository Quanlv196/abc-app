import fs from 'node:fs';
import path from 'node:path';

import { getFeedback } from '@/content/content-loader';

import { APP_SOUNDS, getAudioModule } from './app-sound-assets';

describe('app-owned sounds', () => {
  it('resolves the tap sound and still resolves content assets', () => {
    expect(getAudioModule(APP_SOUNDS.tap)).toBeDefined();
    const contentSfx = Object.values(getFeedback().sfx)[0];
    expect(contentSfx).toBeDefined();
    expect(getAudioModule(contentSfx!.file)).toBeDefined();
    expect(getAudioModule('assets/audio/ui/missing.wav')).toBeUndefined();
  });

  it('tap file is a short 16-bit PCM mono WAV', () => {
    const wav = fs.readFileSync(path.join(__dirname, '../../..', APP_SOUNDS.tap));
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.toString('ascii', 8, 12)).toBe('WAVE');
    expect(wav.readUInt16LE(20)).toBe(1); // PCM
    expect(wav.readUInt16LE(22)).toBe(1); // mono
    expect(wav.readUInt16LE(34)).toBe(16);
    const seconds = wav.readUInt32LE(40) / wav.readUInt32LE(28);
    expect(seconds).toBeLessThan(0.2); // a tap must never overlap the next one
  });
});
