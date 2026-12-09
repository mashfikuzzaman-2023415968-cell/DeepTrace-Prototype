// The registry's guard runs before a Survivor-reported entry is saved (p3 carry-over): a refused entry is never stored.
import { beforeEach, describe, expect, it } from 'vitest';
import type { EvidenceItem } from '@/core/contracts';
import { caseStore, session } from '@/core/store';
import { addSurvivorReported, RegistryRefused, type ThreatAccount } from './store';

const item = { id: 'e1', sealedAt: '2026-12-03T21:15:00.000Z', context: {} } as EvidenceItem;
const account = (over: Partial<ThreatAccount>): ThreatAccount =>
  ({ platform: 'whatsapp', account: '01XXXXXXXXX', items: [item], firstSeen: item.sealedAt, ...over });

beforeEach(async () => {
  await caseStore.wipeAll();
  await session.setPin('2468');
  await caseStore.createCase('bn');
});

describe('addSurvivorReported', () => {
  it('saves a valid entry with exactly one label, Survivor-reported', async () => {
    const e = await addSurvivorReported(account({}), false);
    expect(e).toMatchObject({ label: 'survivor_reported', incident: 'threat', includeIn: [] });
    expect(await caseStore.listRegistry()).toHaveLength(1);
  });

  it('a draft the registry refuses (a time in the future) is not saved', async () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    await expect(addSurvivorReported(account({ firstSeen: future }), false)).rejects.toBeInstanceOf(RegistryRefused);
    expect(await caseStore.listRegistry()).toEqual([]);
  });
});
