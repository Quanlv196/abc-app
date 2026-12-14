#!/usr/bin/env node
/**
 * Synthesizes the app-owned button tap sound (16-bit PCM mono WAV, deterministic).
 * Not part of the content package, so `content:import` never overwrites it.
 *
 *   node scripts/generate-ui-tap-sounds.mjs                     → assets/audio/ui/tap-soft.wav (keyboard)
 *   node scripts/generate-ui-tap-sounds.mjs --variant pop       → same file, other variant
 *   node scripts/generate-ui-tap-sounds.mjs --preview <dir>     → every variant into <dir> to audition
 */
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const OUT_FILE = 'assets/audio/ui/tap-soft.wav';

/** Seeded PRNG (mulberry32) so the noise transient is identical on every run. */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Render `durationS` seconds; `sample(t, state)` returns one raw sample. */
function render(durationS, sample) {
  const n = Math.round(durationS * SAMPLE_RATE);
  const out = new Float64Array(n);
  const state = { phase: [0, 0, 0], rand: mulberry32(7), lp: 0, prevLp: 0 };
  for (let i = 0; i < n; i++) out[i] = sample(i / SAMPLE_RATE, state);
  return out;
}

/** Advance oscillator `k` at `freq` Hz and return sin(phase). */
function osc(state, k, freq) {
  state.phase[k] += (2 * Math.PI * freq) / SAMPLE_RATE;
  return Math.sin(state.phase[k]);
}

/** Band-limited noise: one-pole low-pass then a first-difference high-pass. */
function softNoise(state, cutoffHz) {
  const alpha = 1 - Math.exp((-2 * Math.PI * cutoffHz) / SAMPLE_RATE);
  state.lp += alpha * (state.rand() * 2 - 1 - state.lp);
  const hp = state.lp - state.prevLp;
  state.prevLp = state.lp;
  return hp * 4;
}

const VARIANTS = {
  // Damped mechanical key: low "thock" body with a falling pitch + a tiny muted click.
  keyboard: () =>
    render(0.09, (t, s) => {
      const body = osc(s, 0, 190 + 130 * Math.exp(-t / 0.006)) * Math.exp(-t / 0.018);
      const plate = osc(s, 1, 610) * 0.18 * Math.exp(-t / 0.008);
      const click = softNoise(s, 4000) * 0.35 * Math.exp(-t / 0.0025);
      return 0.6 * body + plate + click;
    }),
  // Water-drop "bloop": short upward sweep.
  pop: () =>
    render(0.08, (t, s) => {
      const freq = 300 + 700 * (1 - Math.exp(-t / 0.01));
      return osc(s, 0, freq) * Math.min(1, t / 0.002) * Math.exp(-t / 0.025);
    }),
  // Soft wooden marimba tick.
  wood: () =>
    render(0.14, (t, s) => {
      const fundamental = osc(s, 0, 520) * Math.exp(-t / 0.05);
      const overtone = osc(s, 1, 2080) * 0.12 * Math.exp(-t / 0.01);
      return Math.min(1, t / 0.001) * (fundamental + overtone);
    }),
};

/** Fade the tail (no end click) and scale the peak to `peak` (taps repeat a lot: keep them quiet). */
function finish(samples, peak = 0.5, fadeS = 0.008) {
  const fade = Math.round(fadeS * SAMPLE_RATE);
  for (let i = 0; i < fade; i++) samples[samples.length - 1 - i] *= i / fade;
  const max = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  return samples.map((v) => (v / max) * peak);
}

function toWav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function write(file, variant) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, toWav(finish(VARIANTS[variant]())));
  console.log(`✓ ${variant} → ${file}`);
}

/** Value after `name`; undefined if the flag is absent, exits if it is present without a value. */
function argValue(name) {
  const i = process.argv.indexOf(name);
  if (i === -1) return undefined;
  const value = process.argv[i + 1];
  if (value === undefined || value.startsWith('--')) {
    console.error(`${name} needs a value`);
    process.exit(1);
  }
  return value;
}

const previewDir = argValue('--preview');
if (previewDir) {
  Object.keys(VARIANTS).forEach((v) => write(path.join(previewDir, `tap-${v}.wav`), v));
} else {
  const variant = argValue('--variant') ?? 'keyboard';
  if (!VARIANTS[variant]) {
    console.error(`unknown variant "${variant}"; choose: ${Object.keys(VARIANTS).join(', ')}`);
    process.exit(1);
  }
  write(OUT_FILE, variant);
}
