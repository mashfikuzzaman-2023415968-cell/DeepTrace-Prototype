// T-CLUSTER (spec 9.1, FR-5.1): the families of my P1 fixtures group within HAMMING_LIKELY, unrelated pictures do
// not, and the person can take an item out. The pHashes are the measured ones in seal/fixtures/pairs.json.
import { describe, expect, it } from 'vitest';
import type { EvidenceItem } from '@/core/contracts';
import pairs from '../../seal/fixtures/pairs.json';
import { clusters } from './clusters';

const P = pairs.pictures as Record<string, string>;
/** A sealed screenshot with a fixture's measured pHash, seen on a given day. */
function item(picture: string, day: number, platform: EvidenceItem['context']['platform'] = 'facebook'): EvidenceItem {
  return {
    id: picture, caseId: 'c', kind: 'screenshot', source: 'survivor', nsfw: 'safe', phash: P[picture], sealedAt: `2026-12-0${day}T09:00:00.000Z`,
    context: { platform, firstSeenAt: `2026-12-0${day}T08:00:00.000Z` },
  };
}

describe('T-CLUSTER', () => {
  const items = [
    item('original.png', 1), item('reencode-q60.jpg', 3, 'telegram'), item('crop.png', 2), // 0 and 2 bits: one family
    item('crop-90.png', 4), // 12 bits: "possibly", outside HAMMING_LIKELY, so not grouped
    item('unrelated-1.png', 5), item('unrelated-2.png', 6), item('unrelated-3.png', 7), item('unrelated-4.png', 8),
  ];

  it('groups the re-encode and the light crop with the original, and nothing else', () => {
    const { groups, alone } = clusters(items);
    expect(groups).toHaveLength(1);
    expect(groups[0].items.map((e) => e.id)).toEqual(['original.png', 'crop.png', 'reencode-q60.jpg']); // oldest seen first
    expect(alone.map((e) => e.id)).toEqual(['crop-90.png', 'unrelated-1.png', 'unrelated-2.png', 'unrelated-3.png', 'unrelated-4.png']);
  });

  it('gives the group its first and last seen and its platforms', () => {
    const [g] = clusters(items).groups;
    expect(g.firstSeen).toBe('2026-12-01T08:00:00.000Z');
    expect(g.lastSeen).toBe('2026-12-03T08:00:00.000Z');
    expect(g.platforms).toEqual(['facebook', 'telegram']);
  });

  it('lets the person take an item out, and a group of one is no group', () => {
    const { groups, alone } = clusters(items, ['crop.png', 'reencode-q60.jpg']);
    expect(groups).toEqual([]);
    expect(alone.map((e) => e.id)).toContain('original.png');
  });

  it('keeps links (no pHash) on their own', () => {
    const link: EvidenceItem = { id: 'link', caseId: 'c', kind: 'link', source: 'survivor', nsfw: 'not_run', sealedAt: '2026-12-01T00:00:00.000Z', context: { url: 'https://t.me/demo_dhaka_gossip/412' } };
    const { groups, alone } = clusters([link, ...items.slice(0, 2)]);
    expect(groups[0].items).toHaveLength(2);
    expect(alone.map((e) => e.id)).toEqual(['link']);
  });
});
