// Store smoke test (spec 8.0 accept), the lock rules, wipeAll and the privacy guarantees of the vault.
// Runs on fake-indexeddb (vitest.setup.ts). The PIN is derived with the real 210,000 PBKDF2 iterations.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { caseStore, LockedError, session } from './index';
import { db } from './db';

const PIN = '2468';

beforeEach(async () => {
  await caseStore.wipeAll();
});
afterEach(() => vi.useRealTimers());

async function freshCase() {
  await session.setPin(PIN);
  return caseStore.createCase('bn');
}

describe('store smoke (spec 8.0)', () => {
  it('declares all 14 tables of spec 4.2, each indexed only by id and caseId', () => {
    expect(db.tables.map((t) => t.name).sort()).toEqual(['alerts', 'blobs', 'cases', 'checkins', 'custody', 'edges', 'evidence',
      'handovers', 'kv', 'ladder', 'monitoring', 'nodes', 'plans', 'registry']);
    for (const t of db.tables) expect([t.schema.primKey.name, ...t.schema.indexes.map((i) => i.name)]).toEqual(['id', 'caseId']);
  });

  it('create, add evidence with a blob, lock, fail to read, unlock, read, verify custody', async () => {
    const c = await freshCase();
    expect(c.code).toMatch(/^NT-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/);
    expect(c.contact).toEqual({ channel: 'none' }); // FR-1.4: no contact by default

    const bytes = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4]);
    const ev = await caseStore.addEvidence({ kind: 'screenshot', source: 'survivor', nsfw: 'safe', context: {}, mime: 'image/png' },
      new Blob([bytes], { type: 'image/png' }));
    expect(ev.blobId).toBeTruthy();

    session.lock();
    await expect(caseStore.listEvidence()).rejects.toBeInstanceOf(LockedError);
    await expect(caseStore.getBlob(ev.id)).rejects.toBeInstanceOf(LockedError);

    expect(await session.unlock(PIN)).toBe(true);
    const [back] = await caseStore.listEvidence();
    expect(back.id).toBe(ev.id);
    const blob = await caseStore.getBlob(ev.id);
    const read = await new Promise<ArrayBuffer>((r) => { const f = new FileReader(); f.onload = () => r(f.result as ArrayBuffer); f.readAsArrayBuffer(blob!); });
    expect(Array.from(new Uint8Array(read))).toEqual(Array.from(bytes));

    const custody = await caseStore.listCustody();
    expect(custody.map((e) => e.action)).toEqual(['sealed']); // addEvidence appends `sealed`
    expect(await caseStore.verifyCustody()).toEqual({ ok: true });
  });

  it('stores only ciphertext: no plaintext of a case appears in IndexedDB', async () => {
    await freshCase();
    await caseStore.addEvidence({ kind: 'link', source: 'survivor', nsfw: 'not_run', context: { account: '@fake_profile_21' } });
    const rows = await db.table('evidence').toArray();
    expect(Object.keys(rows[0]).sort()).toEqual(['caseId', 'ct', 'id', 'iv']);
    expect(new TextDecoder().decode(rows[0].ct)).not.toContain('fake_profile');
  });
});

describe('session', () => {
  it('a wrong PIN returns false and reveals nothing', async () => {
    await freshCase();
    session.lock();
    expect(await session.unlock('1357')).toBe(false);
    expect(session.isUnlocked()).toBe(false);
    await expect(caseStore.getActiveCase()).rejects.toBeInstanceOf(LockedError);
  });

  it('after 5 misses even the right PIN fails for 30 s', async () => {
    await freshCase();
    session.lock();
    const t0 = Date.now();
    const now = vi.spyOn(Date, 'now').mockReturnValue(t0);
    for (let i = 0; i < 5; i++) expect(await session.unlock('0000')).toBe(false);
    expect(await session.unlock(PIN)).toBe(false);
    now.mockReturnValue(t0 + 30_001);
    expect(await session.unlock(PIN)).toBe(true);
    now.mockRestore();
  });

  it('accepts 4 to 8 digits only, and only one PIN', async () => {
    await expect(session.setPin('123')).rejects.toThrow();
    await expect(session.setPin('12a4')).rejects.toThrow();
    await session.setPin(PIN);
    await expect(session.setPin('13579')).rejects.toThrow();
  });

  it('unlocking starts the idle lock by itself (no caller has to remember it)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await session.setPin(PIN); // setPin unlocks; the demo loader and the PIN screen both come in this way
    expect(session.isUnlocked()).toBe(true);
    vi.advanceTimersByTime(120_001);
    expect(session.isUnlocked()).toBe(false);
  });

  it('locks after 2 idle minutes, and activity restarts the timer', async () => {
    await session.setPin(PIN);
    vi.useFakeTimers();
    session.startIdleTimer();
    vi.advanceTimersByTime(119_000);
    dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(119_000);
    expect(session.isUnlocked()).toBe(true);
    vi.advanceTimersByTime(1_001);
    expect(session.isUnlocked()).toBe(false);
  });
});

describe('wipeAll', () => {
  it('leaves no notes database, no storage and a locked session', async () => {
    await freshCase();
    localStorage.setItem('dt.lang', 'bn');
    sessionStorage.setItem('x', '1');
    await caseStore.wipeAll();
    expect(session.isUnlocked()).toBe(false);
    expect(await session.hasPin()).toBe(false); // reading reopens an empty database: nothing survived
    await caseStore.wipeAll();
    expect((await indexedDB.databases()).map((d) => d.name)).not.toContain('notes');
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
});

describe('privacy rules', () => {
  it('monitoring is off by default, and turning it on and off never touches evidence', async () => {
    await freshCase();
    await caseStore.addEvidence({ kind: 'link', source: 'survivor', nsfw: 'not_run', context: {} });
    const m = await caseStore.getMonitoring();
    expect(m).toMatchObject({ enabled: false, notifications: 'off' });
    await caseStore.setMonitoring({ ...m, enabled: true, sources: ['link_watch'] });
    await caseStore.setMonitoring({ ...m, enabled: false });
    expect(await caseStore.listEvidence()).toHaveLength(1);
  });

  it('no cross-case reads: a new case sees none of the old case', async () => {
    await freshCase();
    const a = await caseStore.upsertRegistry({ username: '@x', platform: 'facebook', observedAt: '2026-12-01T00:00:00.000Z',
      incident: 'threat', label: 'observed', evidenceIds: [], includeIn: [] });
    await caseStore.createCase('bn'); // case B becomes active
    expect(await caseStore.listRegistry()).toEqual([]);
    await expect(caseStore.upsertRegistry({ ...a })).rejects.toThrow(); // cannot overwrite case A's entry from B
  });

  it('updateEvidence cannot change hashes or the blob', async () => {
    await freshCase();
    const ev = await caseStore.addEvidence({ kind: 'link', source: 'survivor', nsfw: 'not_run', context: {}, sha256: 'a'.repeat(64) });
    const next = await caseStore.updateEvidence(ev.id, { nsfw: 'safe', sha256: 'b'.repeat(64) } as never);
    expect(next.sha256).toBe('a'.repeat(64));
    expect(next.nsfw).toBe('safe');
  });

  it('custody entries chain in order, even when appended at the same time', async () => {
    await freshCase();
    await Promise.all([1, 2, 3].map((i) => caseStore.appendCustody({ action: 'context_added', detail: `step ${i}` })));
    const chain = await caseStore.listCustody();
    expect(chain).toHaveLength(3);
    expect(await caseStore.verifyCustody()).toEqual({ ok: true });
  });
});

describe('case isolation on every write', () => {
  it('no write can overwrite a row of another case', async () => {
    await freshCase();
    await caseStore.upsertNodes([{ id: 'n1', caseId: 'x', kind: 'post', platform: 'facebook', label: 'a', firstSeenAt: '2026-12-01T00:00:00.000Z', simulated: false }]);
    await caseStore.createCase('bn'); // case B
    await expect(caseStore.upsertNodes([{ id: 'n1', caseId: 'x', kind: 'post', platform: 'facebook', label: 'b', firstSeenAt: '2026-12-01T00:00:00.000Z', simulated: false }])).rejects.toThrow();
    expect((await caseStore.getGraph()).nodes).toEqual([]);
  });
});
