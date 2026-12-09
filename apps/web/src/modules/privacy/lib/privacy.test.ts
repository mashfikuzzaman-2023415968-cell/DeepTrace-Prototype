// T-WIPE (spec 9): after "Delete everything" every table of the store is empty. Runs on fake-indexeddb.
import { describe, expect, it } from 'vitest';
import { db } from '@/core/store/db';
import { caseStore, session } from '@/core/store';
import { isConfirmWord } from './privacy';

describe('T-WIPE', () => {
  it('Delete everything leaves every one of the 14 tables empty', async () => {
    await caseStore.wipeAll();
    await session.setPin('2468');
    const c = await caseStore.createCase('bn');
    const e = await caseStore.addEvidence(
      { kind: 'screenshot', source: 'survivor', nsfw: 'safe', context: { platform: 'telegram' } },
      new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
    );
    await caseStore.upsertRegistry({ username: 'demo', platform: 'telegram', observedAt: e.sealedAt, incident: 'distribution',
      label: 'observed', evidenceIds: [e.id], includeIn: [] });
    await caseStore.setLadder([{ id: 'platform_report', status: 'in_progress' }]);
    await caseStore.setCheckIns([{ id: 'x', caseId: c.id, dueAt: e.sealedAt, label: '24h', channel: 'none', state: 'scheduled', simulated: true }]);
    await caseStore.setMonitoring({ caseId: c.id, enabled: false, sources: [], paused: false, notifications: 'off' });
    expect(await db.table('evidence').count()).toBeGreaterThan(0);

    await caseStore.wipeAll(); // what Delete everything calls

    for (const t of db.tables) expect(await t.count(), t.name).toBe(0);
    expect(db.tables).toHaveLength(14);
  });

  it('only DELETE or মুছুন confirms', () => {
    expect(isConfirmWord('DELETE')).toBe(true);
    expect(isConfirmWord(' delete ')).toBe(true);
    expect(isConfirmWord('মুছুন')).toBe(true);
    for (const w of ['', 'DEL', 'yes', 'মুছে', 'DELETE everything']) expect(isConfirmWord(w)).toBe(false);
  });
});
