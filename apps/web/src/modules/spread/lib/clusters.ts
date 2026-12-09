/**
 * Re-post grouping (FR-5.1, FR-5.2): the survivor's own sealed items, grouped when their pHashes are within
 * HAMMING_LIKELY ("likely the same image", never "the same"). Only what the person sealed: nothing is searched.
 * The P1 calibration (docs/work/p1-sara/calibration.md) kept the band at 10: re-encodes and light crops group;
 * heavy crops and screenshots of a whole post may not, and the screen says so.
 */
import type { EvidenceItem, Platform } from '@/core/contracts';
import { HAMMING_LIKELY, hamming } from '@/core/hash';

/** A group of items that are likely the same image, with when and where they were seen. */
export interface Cluster {
  items: EvidenceItem[]; // oldest seen first
  firstSeen: string;
  lastSeen: string;
  platforms: Platform[];
}

/** When the survivor first saw an item: what they wrote, else when they sealed it. */
export function seenAt(e: EvidenceItem): string {
  return e.context.firstSeenAt ?? e.sealedAt;
}

/**
 * Groups the items. Items without a pHash (links), and items the person took out (`ungrouped`), stay on their own.
 * Grouping is transitive (single link): if A is close to B and B to C, all three are one group.
 */
export function clusters(items: EvidenceItem[], ungrouped: string[] = []): { groups: Cluster[]; alone: EvidenceItem[] } {
  const out = new Set(ungrouped);
  const hashed = items.filter((e) => e.phash && !out.has(e.id));
  const parent = new Map(hashed.map((e) => [e.id, e.id]));
  const root = (id: string): string => (parent.get(id) === id ? id : root(parent.get(id)!));
  for (let i = 0; i < hashed.length; i += 1) {
    for (let j = i + 1; j < hashed.length; j += 1) {
      if (hamming(hashed[i].phash!, hashed[j].phash!) <= HAMMING_LIKELY) parent.set(root(hashed[j].id), root(hashed[i].id));
    }
  }
  const byRoot = new Map<string, EvidenceItem[]>();
  for (const e of hashed) byRoot.set(root(e.id), [...(byRoot.get(root(e.id)) ?? []), e]);

  const groups: Cluster[] = [];
  const grouped = new Set<string>();
  for (const members of byRoot.values()) {
    if (members.length < 2) continue;
    const sorted = [...members].sort((a, b) => seenAt(a).localeCompare(seenAt(b)));
    sorted.forEach((e) => grouped.add(e.id));
    groups.push({
      items: sorted, firstSeen: seenAt(sorted[0]), lastSeen: seenAt(sorted[sorted.length - 1]),
      platforms: [...new Set(sorted.flatMap((e) => (e.context.platform ? [e.context.platform] : [])))],
    });
  }
  groups.sort((a, b) => a.firstSeen.localeCompare(b.firstSeen));
  const alone = items.filter((e) => !grouped.has(e.id)).sort((a, b) => seenAt(a).localeCompare(seenAt(b)));
  return { groups, alone };
}
