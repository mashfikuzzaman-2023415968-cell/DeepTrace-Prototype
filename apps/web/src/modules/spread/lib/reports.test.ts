// Reports (FR-5.7): the links per tab, and "Mark as submitted" through the real store, which must never downgrade an
// official verification and must mark the status as simulated.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DistNode } from '@/core/contracts';
import { caseStore, session } from '@/core/store';
import { saveRegistryEntry } from './registryWrite';
import { isSubmitted, markSubmitted, reportKey, reportLinks } from './reports';

const node = (platform: DistNode['platform'], url: string): DistNode => ({
  id: url, caseId: 'c', kind: 'post', platform, label: url, url, firstSeenAt: '2026-11-02T00:00:00.000Z', simulated: false,
});
const base = { observedAt: '2026-11-02T00:00:00.000Z', incident: 'distribution' as const, evidenceIds: [], includeIn: [] };

beforeEach(async () => {
  await caseStore.wipeAll();
  await session.setPin('2468');
  await caseStore.createCase('en');
});
afterEach(() => session.lock());

describe('reports', () => {
  it('puts every platform in one tab and lists each link once', () => {
    expect(reportKey('tiktok')).toBe('other');
    expect(reportKey('telegram')).toBe('telegram');
    const nodes = [node('telegram', 'https://t.me/a/1'), node('facebook', 'https://facebook.com/p')];
    const registry = [{ ...base, id: 'r', caseId: 'c', platform: 'telegram' as const, label: 'observed' as const, postUrl: 'https://t.me/a/1', profileUrl: 'https://t.me/a' }];
    expect(reportLinks('telegram', nodes, registry)).toEqual(['https://t.me/a/1', 'https://t.me/a']);
    expect(reportLinks('instagram', nodes, registry)).toEqual([]);
  });

  it('marks a tab submitted, simulated, and never downgrades officially_verified', async () => {
    await caseStore.upsertRegistry({ ...base, platform: 'telegram', label: 'observed', username: 'a' });
    await caseStore.upsertRegistry({ ...base, platform: 'telegram', label: 'officially_verified', labelEvidence: 'Demo office letter (fictional)', username: 'b' });
    await caseStore.upsertRegistry({ ...base, platform: 'facebook', label: 'survivor_reported', username: 'c' });
    const after = await markSubmitted('telegram', '2026-12-09T10:00:00.000Z');
    const by = (u: string) => after.find((r) => r.username === u)!;
    expect(by('a').label).toBe('reported');
    expect(by('b').label).toBe('officially_verified');
    expect(by('a').reportStatus).toEqual({ platform: 'telegram', state: 'submitted', updatedAt: '2026-12-09T10:00:00.000Z', simulated: true });
    expect(by('c').label).toBe('survivor_reported'); // another tab is untouched
    expect(isSubmitted('telegram', after)).toBe(true);
    expect(isSubmitted('facebook', after)).toBe(false);
  });

  it('does not save an entry the registry guard refuses (an unknown key)', async () => {
    const stored = await caseStore.upsertRegistry({ ...base, platform: 'telegram', label: 'observed', username: 'd',
      notes: 'lives near the station' } as never); // written straight to the store, as an older build might have
    const after = await markSubmitted('telegram', '2026-12-09T10:00:00.000Z');
    expect(after.find((r) => r.id === stored.id)).toEqual(stored); // returned unchanged
    expect((await caseStore.listRegistry()).find((r) => r.id === stored.id)?.reportStatus).toBeUndefined();
    expect(await saveRegistryEntry({ ...base, platform: 'telegram', label: 'observed', username: 'e', notes: 'x' } as never)).toBeNull();
    expect((await caseStore.listRegistry()).some((r) => r.username === 'e')).toBe(false);
  });
});
