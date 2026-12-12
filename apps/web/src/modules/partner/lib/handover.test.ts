// T-HANDOVER (web half): through the real encrypted store (fake-indexeddb) with the referral API stubbed. Send writes
// one hand-over whose summary is exactly buildPackSummary's; Withdraw deletes the server copy and marks it withdrawn;
// an acknowledgement is saved; with an under-18 answer nothing is sent or stored.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, type ApiResult } from '@/core/api';
import { useUi } from '@/core/state/ui';
import { buildPackSummary, caseStore, session } from '@/core/store';
import { checkStatus, readExt, send, summaryFacts, summaryFor, variantFor, withdraw } from './handover';
import { acknowledge, institutionFor, isoWeek } from './partner';

const CREATED = { id: 'id-1', token: 'tok-1', expiresAt: '2026-12-13T10:00:00.000Z' };
const ok = <T,>(data: T, status = 200) => ({ ok: true, status, data }) as ApiResult<never>;

beforeEach(async () => {
  await caseStore.wipeAll();
  useUi.setState({ under18: false });
  await session.setPin('2468');
  await caseStore.createCase('en');
  await caseStore.addEvidence({ kind: 'screenshot', source: 'survivor', nsfw: 'safe', sha256: 'a'.repeat(64), phash: 'b'.repeat(16),
    context: { url: 'https://t.me/demo_channel/12', platform: 'telegram', caption: 'first post' } });
  await caseStore.upsertRegistry({ username: 'demo_channel', platform: 'telegram', observedAt: '2026-12-01T00:00:00.000Z',
    incident: 'distribution', label: 'observed', evidenceIds: [], includeIn: ['pcsw'] });
});
afterEach(() => {
  vi.restoreAllMocks();
  session.lock();
});

describe('T-HANDOVER', () => {
  it('Send writes exactly one hand-over with exactly the summary fields, and posts nothing else', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(ok(CREATED, 201));
    const summary = await summaryFor('pcsw');
    const all = await buildPackSummary({ variant: 'pcsw', evidenceIds: (await caseStore.listEvidence()).map((e) => e.id),
      registryIds: (await caseStore.listRegistry()).map((e) => e.id), includeSignals: false });
    expect(summary).toEqual(all);

    const r = await send('pcsw', summary, 72);
    expect(r.ok).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0]).toBe('/referral/handovers');
    expect(post.mock.calls[0][1]).toEqual({ caseCode: summary.caseCode, recipient: 'pcsw', summary, expiresInHours: 72 });
    expect(Object.keys(post.mock.calls[0][1] as object).sort()).toEqual(['caseCode', 'expiresInHours', 'recipient', 'summary']);

    const stored = await caseStore.listHandovers();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: 'id-1', token: 'tok-1', recipient: 'pcsw', expiresAt: CREATED.expiresAt });
    expect(stored[0].summary).toEqual(summary);
    expect(Object.keys(stored[0].summary).sort()).toEqual(['caseCode', 'evidence', 'firedRules', 'registry', 'signalsIncluded', 'situations']);
    expect(JSON.stringify(stored[0])).not.toMatch(/blob|2468|data:/);
  });

  it('Withdraw deletes the server copy and marks it withdrawn', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(ok(CREATED, 201));
    const del = vi.spyOn(api, 'del').mockResolvedValue(ok(undefined, 204));
    await send('pcsw', await summaryFor('pcsw'), 72);
    expect(await withdraw('id-1')).toBe(true);
    expect(del).toHaveBeenCalledWith('/referral/handovers/id-1');
    expect(Object.keys((await readExt()).withdrawn)).toEqual(['id-1']);
  });

  it('Withdraw marks nothing when the server cannot be reached', async () => {
    vi.spyOn(api, 'del').mockResolvedValue({ ok: false, error: 'network' });
    expect(await withdraw('id-1')).toBe(false);
    expect((await readExt()).withdrawn).toEqual({});
  });

  it('saves the acknowledgement once it arrives', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(ok(CREATED, 201));
    const r = await send('nlaso', await summaryFor('nlaso'), 24);
    if (!r.ok) throw new Error(r.reason);
    const ack = { at: '2026-12-10T10:00:00.000Z', by: 'Caseworker', note: 'Received.', simulated: true as const };
    vi.spyOn(api, 'get').mockResolvedValue(ok({ status: 'acknowledged', ack }));
    const s = await checkStatus(r.handover);
    expect(s.status).toBe('acknowledged');
    expect((await caseStore.listHandovers())[0].ack).toEqual(ack);
  });

  it('maps 410 to expired and 404 to withdrawn', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(ok(CREATED, 201));
    const r = await send('ngo', await summaryFor('ngo'), 48);
    if (!r.ok) throw new Error(r.reason);
    vi.spyOn(api, 'get').mockResolvedValueOnce({ ok: false, status: 410, error: 'http' })
      .mockResolvedValueOnce({ ok: false, status: 404, error: 'http' });
    expect((await checkStatus(r.handover)).status).toBe('expired');
    expect((await checkStatus(r.handover)).status).toBe('withdrawn');
  });

  it('sends and stores nothing once someone under 18 is involved', async () => {
    const post = vi.spyOn(api, 'post');
    const summary = await summaryFor('pcsw');
    useUi.setState({ under18: true });
    expect(await send('pcsw', summary, 72)).toEqual({ ok: false, reason: 'child' });
    expect(post).not.toHaveBeenCalled();
    expect(await caseStore.listHandovers()).toEqual([]);
  });

  it('stores nothing when the server refuses', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ ok: false, status: 422, error: 'http' });
    expect(await send('pcsw', await summaryFor('pcsw'), 72)).toEqual({ ok: false, reason: 'refused' });
    expect(await caseStore.listHandovers()).toEqual([]);
  });
});

describe('summary for a recipient', () => {
  it('uses the lawyer pack for NLASO, so a PCSW-only registry entry is left out', async () => {
    expect(variantFor('nlaso')).toBe('lawyer');
    expect((await summaryFor('nlaso')).registry).toEqual([]);
    expect((await summaryFor('university_committee')).registry).toHaveLength(1);
  });

  it('counts what the person will send', async () => {
    expect(summaryFacts(await summaryFor('pcsw'))).toEqual({ fingerprints: 1, links: 1, accounts: 1, rules: 0, notes: 1, posts: 0 }); // no map in this case, so no source graph
  });
});

describe('outcome row helpers', () => {
  it('gives ISO weeks, including the year edges', () => {
    expect(isoWeek(new Date('2026-12-10T12:00:00Z'))).toBe('2026-W50');
    expect(isoWeek(new Date('2026-01-01T12:00:00Z'))).toBe('2026-W01');
    expect(isoWeek(new Date('2027-01-01T12:00:00Z'))).toBe('2026-W53');
    expect(isoWeek(new Date('2024-12-30T12:00:00Z'))).toBe('2025-W01');
  });

  it('uses the local day, so a Monday just after midnight is its own week', () => {
    expect(isoWeek(new Date(2026, 11, 14, 0, 30))).toBe('2026-W51'); // Monday 14 Dec 2026, 00:30 local
    expect(isoWeek(new Date(2026, 11, 13, 23, 30))).toBe('2026-W50');
  });

  it('a partner call that core/api refuses (it throws for image data) fails, without throwing', async () => {
    vi.spyOn(api, 'post').mockImplementation(() => { throw new Error('image data'); });
    expect(await acknowledge('id', 'Caseworker', 'data:image/png;base64,iVBORw0KGgo=')).toEqual({ ok: false, reason: 'offline' });
  });

  it('maps each recipient to its fictional institution code', () => {
    expect(institutionFor('pcsw')).toBe('demo-police-desk');
    expect(institutionFor('nlaso')).toBe('demo-legal-aid');
    expect(institutionFor('university_committee')).toBe('demo-university');
    expect(institutionFor('ngo')).toBe('demo-ngo');
  });
});
