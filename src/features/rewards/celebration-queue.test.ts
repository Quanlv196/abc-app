import { createProfileProgress } from '@/features/progress/progress-defaults';
import type { ProfileProgress } from '@/features/progress/progress-types';

import { ackAllCelebrations, ackCelebration, celebrationHead, markStickersSeen } from './celebration-queue';

const profile = (over: Partial<ProfileProgress>): ProfileProgress => ({
  ...createProfileProgress('p', 'Bé', '#fff', 't'),
  ...over,
});

describe('celebration queue', () => {
  it('shows the oldest first; reading the head removes nothing', () => {
    const p = profile({ pendingCelebrations: ['a', 'b'] });
    expect(celebrationHead(p)).toBe('a');
    expect(celebrationHead(p)).toBe('a');
    expect(celebrationHead(profile({}))).toBeUndefined();
  });

  it('confirming twice equals once: the next sticker is not skipped', () => {
    const once = ackCelebration(profile({ pendingCelebrations: ['a', 'b'] }), 'a');
    expect(once.pendingCelebrations).toEqual(['b']);
    expect(ackCelebration(once, 'a')).toBe(once);
  });

  it('confirming an id that is not waiting changes nothing', () => {
    const p = profile({ pendingCelebrations: ['a'] });
    expect(ackCelebration(p, 'ghost')).toBe(p);
  });

  it('confirming keeps the sticker and its "new" mark for the album', () => {
    const stickers = [{ id: 'a', unlockedAt: 't', seen: false }];
    expect(ackCelebration(profile({ stickers, pendingCelebrations: ['a'] }), 'a').stickers).toBe(stickers);
  });
});

describe('ackAllCelebrations', () => {
  it('empties the queue, keeps every sticker "new", and is a no-op when nothing waits', () => {
    const stickers = ['a', 'b', 'c', 'd'].map((id) => ({ id, unlockedAt: 't', seen: false }));
    const all = ackAllCelebrations(profile({ stickers, pendingCelebrations: ['a', 'b', 'c', 'd'] }));
    expect(all.pendingCelebrations).toEqual([]);
    expect(all.stickers).toBe(stickers);
    expect(ackAllCelebrations(all)).toBe(all);
  });
});

describe('markStickersSeen', () => {
  it('clears every "new" mark, and is a no-op when there is none', () => {
    const p = profile({ stickers: [{ id: 'a', unlockedAt: 't', seen: true }, { id: 'b', unlockedAt: 't', seen: false }] });
    const seen = markStickersSeen(p);
    expect(seen.stickers.every((s) => s.seen)).toBe(true);
    expect(markStickersSeen(seen)).toBe(seen);
  });
});

describe('takeAutoOpenTurn', () => {
  it('gives each child one turn per app session', () => {
    jest.isolateModules(() => {
      const queue = require('./celebration-queue') as typeof import('./celebration-queue');
      expect(['bin', 'bin', 'na', 'bin', 'na'].map(queue.takeAutoOpenTurn)).toEqual([true, false, true, false, false]);
    });
  });
});
