/**
 * Golden fixture for persisted schema v1. If this test breaks, the stored shape changed:
 * bump PROGRESS_VERSION, add fixtures/progress-v2.json and write `migrate` — do NOT just
 * update the fixture (children's real data on iPads is in v1 shape).
 */
import fixture from './fixtures/progress-v1.json';
import { normalizeRoot } from './normalize-profile';
import { parseProgressJson } from './progress-recovery-actions';
import { PROGRESS_VERSION } from './progress-types';
import { sanitizeProgress } from './sanitize-progress';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('progress v1 golden fixture', () => {
  it('fixture version matches the current schema version', () => {
    expect(fixture.version).toBe(PROGRESS_VERSION);
  });

  it('hydrates (normalize + sanitize) to exactly the stored state — lossless', () => {
    expect(sanitizeProgress(normalizeRoot(fixture.state))).toEqual(fixture.state);
  });

  it('round-trips through the shared JSON validator', () => {
    const parsed = parseProgressJson(JSON.stringify(fixture));
    expect(parsed.ok && parsed.root).toEqual(fixture.state);
  });

  it('rejects invalid, foreign and newer-version JSON', () => {
    expect(parseProgressJson('{oops')).toEqual({ ok: false, reason: 'invalid-json' });
    expect(parseProgressJson('{"hello":1}')).toEqual({ ok: false, reason: 'not-progress' });
    expect(parseProgressJson(JSON.stringify({ ...fixture, version: 99 }))).toEqual({ ok: false, reason: 'newer-version' });
  });
});
