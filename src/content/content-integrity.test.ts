/**
 * Content package integrity: counts, cross-references and asset registry coverage.
 * Guards against a re-import that silently breaks references.
 */
import fs from 'node:fs';
import path from 'node:path';

import feedbackJson from '../../content/feedback.json';
import gamesJson from '../../content/games.json';
import lettersJson from '../../content/letters.json';
import numbersJson from '../../content/numbers.json';
import rewardsJson from '../../content/rewards.json';

import { assetRegistry } from './asset-registry.generated';

const repoRoot = path.resolve(__dirname, '..', '..');

function collectAssetPaths(value: unknown, out: Set<string>): Set<string> {
  if (typeof value === 'string') {
    if (value.startsWith('assets/') && !value.endsWith('.svg')) out.add(value);
  } else if (Array.isArray(value)) {
    value.forEach((v) => collectAssetPaths(v, out));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((v) => collectAssetPaths(v, out));
  }
  return out;
}

const letterIds = new Set(lettersJson.map((l) => l.id));
const numberIds = new Set(numbersJson.map((n) => n.id));

describe('content integrity', () => {
  it('has the expected counts (29 letters, 11 numbers, 35 stickers, 137 strokes)', () => {
    expect(lettersJson).toHaveLength(29);
    expect(numbersJson).toHaveLength(11);
    expect(rewardsJson.stickers).toHaveLength(35);
    const strokes =
      lettersJson.reduce((sum, l) => sum + l.trace.lower.strokes.length + l.trace.upper.strokes.length, 0) +
      numbersJson.reduce((sum, n) => sum + n.trace.strokes.length, 0);
    expect(strokes).toBe(137);
  });

  it('confusableWith points at existing items', () => {
    lettersJson.forEach((l) => l.confusableWith.forEach((id) => expect(letterIds).toContain(id)));
    numbersJson.forEach((n) => n.confusableWith.forEach((id) => expect(numberIds).toContain(id)));
  });

  it('sticker unlock.lessonId points at an existing lesson', () => {
    rewardsJson.stickers.forEach((s) => {
      const lessonId = (s.unlock as { lessonId?: string }).lessonId;
      if (lessonId) expect(letterIds.has(lessonId) || numberIds.has(lessonId)).toBe(true);
    });
  });

  it('every sticker belongs to an existing category', () => {
    const categories = new Set(rewardsJson.categories.map((c) => c.id));
    rewardsJson.stickers.forEach((s) => expect(categories).toContain(s.category));
  });

  it('every referenced PNG/MP3 is in the registry and exists on disk', () => {
    const referenced = new Set<string>();
    [lettersJson, numbersJson, gamesJson, feedbackJson, rewardsJson].forEach((j) => collectAssetPaths(j, referenced));
    expect(referenced.size).toBeGreaterThan(0);
    referenced.forEach((p) => {
      expect(assetRegistry[p]).toBeDefined();
      expect(fs.existsSync(path.join(repoRoot, p))).toBe(true);
    });
  });
});
