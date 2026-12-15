import { parseNext } from './parent-gate-next';

describe('parseNext', () => {
  it.each(['report', 'extend', 'manage'])('accepts %s', (next) => {
    expect(parseNext(next)).toBe(next);
  });

  it.each([undefined, '', 'Report', '/home', 'https://example.com', ['report'], 'toString'])('rejects %p', (next) => {
    expect(parseNext(next)).toBeNull();
  });
});
