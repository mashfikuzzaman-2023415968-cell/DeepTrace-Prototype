// T-EARLIEST (spec 9.1, CP-14 step 4): adding Find copies matches gives exactly one "Earliest observed" node (the one
// posted first among those seen), Matching copy edges for exact or near matches and Edited copy edges for edited ones;
// and no visible string calls the earliest post the original, the origin or the creator.
import { beforeEach, describe, expect, it } from 'vitest';
import type { DiscoverMatch } from '@/core/contracts';
import { caseStore, session } from '@/core/store';
import { earliest } from './graph';
import { addCollectionMatch } from './spread';

const match = (o: Partial<DiscoverMatch>): DiscoverMatch => ({
  id: 'c00', platform: 'facebook', url: 'https://facebook.com/fake.page.demo/posts/1001', handle: '@fake.page.demo',
  postedAt: '2026-11-20T09:12:00.000Z', simulated: true, matchType: 'near', phashDistance: 4, similarity: 'likely_same', earliestObserved: false, ...o,
});

describe('T-EARLIEST', () => {
  beforeEach(async () => {
    await caseStore.wipeAll();
    await session.setPin('2468');
    await caseStore.createCase('bn');
  });

  it('one earliest observed node; matching and edited edges by match type; adding twice changes nothing', async () => {
    await addCollectionMatch(match({ id: 'c02', url: 'https://t.me/demo_campus_whispers/214', handle: 'demo_campus_whispers', postedAt: '2026-11-21T10:00:00.000Z', platform: 'telegram' }));
    await addCollectionMatch(match({ id: 'c01', earliestObserved: true }));
    await addCollectionMatch(match({ id: 'c05', url: 'https://x.com/demo_mirror/status/77', handle: '@demo_mirror', postedAt: '2026-11-23T08:00:00.000Z', platform: 'x', matchType: 'edited', phashDistance: 30, similarity: 'possibly_edited' }));
    await addCollectionMatch(match({ id: 'c01', earliestObserved: true })); // again: no new node

    const { nodes, edges } = await caseStore.getGraph();
    expect(nodes).toHaveLength(3);
    expect(earliest(nodes)?.postedAt).toBe('2026-11-20T09:12:00.000Z');
    expect(edges.map((e) => e.label).sort()).toEqual(['edited_copy', 'matching_copy']);
    const reg = await caseStore.listRegistry();
    expect(reg.every((r) => r.label === 'observed')).toBe(true);
  });
});

describe('T-EARLIEST: wording', () => {
  const files = import.meta.glob<{ default: unknown }>('../../*/i18n/en.json', { eager: true });
  const strings = Object.values(files).flatMap((f) => {
    const out: string[] = [];
    const walk = (v: unknown) => (typeof v === 'string' ? out.push(v) : v && typeof v === 'object' && Object.values(v).forEach(walk));
    walk(f.default);
    return out;
  });

  it('every sentence about the earliest post says observed, and never calls it the original, origin or creator', () => {
    const earliestLines = strings.filter((s) => /earliest/i.test(s));
    expect(earliestLines.length).toBeGreaterThan(0);
    for (const s of earliestLines) {
      expect(s, s).toMatch(/earliest (observed|upload we saw)/i);
      expect(s, s).not.toMatch(/original source|\borigin\b/i);
      if (/creator/i.test(s)) expect(s, s).toMatch(/(not|never)[^.]*creator/i);
    }
  });
});
