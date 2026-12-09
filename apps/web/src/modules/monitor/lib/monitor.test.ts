// T-MON-OFF, T-MON-KEEP, T-MON-APPROVE (spec 8.2 p2-salwa) on the real encrypted store; only the network is replaced.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/core/api';
import type { MonitoringAlert } from '@/core/contracts';
import { bus } from '@/core/events';
import { manifests } from '@/core/module';
import { caseStore, session } from '@/core/store';
import { approve, dismiss, RegistryRejected, fetchAlerts, getMode, setPaused, setQuietMode, startWatch, stop } from './monitor';

const A = 'fa6a856678c84357'; // A_origin of the demo lock file
const MATCH = 'ba6a856678c84b57'; // two bits from A, as feed_A_match is
const ALERT = { id: 'w1-f01', foundAt: '2026-12-09T05:00:00.000Z', url: 'https://facebook.com/groups/demo.dhaka.talk/posts/905',
  channel: 'demo.dhaka.talk', similarity: 'likely_same' as const, phash: MATCH, simulated: true as const };

/** The network, replaced: a watch id, one simulated alert, and a 204 on delete. */
function stubApi() {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ ok: true, status: 200, data: { watchId: 'w1' } });
  const get = vi.spyOn(api, 'get').mockResolvedValue({ ok: true, status: 200, data: [ALERT] });
  const del = vi.spyOn(api, 'del').mockResolvedValue({ ok: true, status: 204, data: undefined });
  return { post, get, del };
}

/** Everything the case holds apart from monitoring settings and alerts. */
async function snapshot() {
  return {
    evidence: await caseStore.listEvidence(), custody: await caseStore.listCustody(),
    registry: await caseStore.listRegistry(), graph: await caseStore.getGraph(),
  };
}

/** A small S1-like case: the sealed screenshot (pHash A) on the map, plus a link item. */
async function seedCase() {
  const shot = await caseStore.addEvidence({ kind: 'screenshot', phash: A, nsfw: 'safe', source: 'survivor',
    context: { url: 'https://facebook.com/fake.page.demo/posts/101', platform: 'facebook', firstSeenAt: '2026-12-05T19:40:00.000Z' } });
  await caseStore.addEvidence({ kind: 'link', nsfw: 'not_run', source: 'survivor', context: { url: 'https://facebook.com/fake.page.demo/posts/101' } });
  const caseId = shot.caseId;
  await caseStore.upsertNodes([{ id: 'page', caseId, kind: 'post', platform: 'facebook', label: 'page', url: shot.context.url,
    firstSeenAt: '2026-12-05T19:40:00.000Z', evidenceId: shot.id, simulated: false }]);
  return shot;
}

const optIn = () => startWatch({ sources: ['simulated_public_feed'], days: 30, notifications: 'in_app' });

beforeEach(async () => {
  await caseStore.wipeAll();
  await session.setPin('2468');
  await caseStore.createCase('bn');
});
afterEach(() => vi.restoreAllMocks());

describe('T-MON-OFF', () => {
  it('a new case has monitoring off, no sources, no notifications, mode Manual, and asks the server nothing', async () => {
    const net = stubApi();
    expect(await caseStore.getMonitoring()).toMatchObject({ enabled: false, sources: [], notifications: 'off', paused: false });
    expect(await getMode()).toBe('manual');
    expect(await fetchAlerts()).toBe(0);
    expect(net.get).not.toHaveBeenCalled();
  });

  it('opting in sends only 16-hex pHashes, sources and an end date', async () => {
    await seedCase();
    const net = stubApi();
    expect(await optIn()).toBe(true);
    const [path, body] = net.post.mock.calls[0];
    expect(path).toBe('/monitoring/watch');
    expect(Object.keys(body as object).sort()).toEqual(['phashes', 'sources', 'until']);
    expect((body as { phashes: string[] }).phashes).toEqual([A]);
    expect(await getMode()).toBe('opt_in');
  });

  it('fails closed: a network error leaves monitoring off', async () => {
    await seedCase();
    vi.spyOn(api, 'post').mockResolvedValue({ ok: false, error: 'network' });
    expect(await optIn()).toBe(false);
    expect((await caseStore.getMonitoring()).enabled).toBe(false);
  });

  it('pause stops fetching; Evidence only turns monitoring off and is remembered', async () => {
    await seedCase();
    const net = stubApi();
    await optIn();
    await setPaused(true);
    expect(await fetchAlerts()).toBe(0);
    expect(net.get).not.toHaveBeenCalled();
    await setQuietMode('evidence_only');
    expect(await getMode()).toBe('evidence_only');
    expect(net.del).toHaveBeenCalledWith('/monitoring/watch/w1');
  });
});

describe('T-MON-KEEP', () => {
  it('stop deletes the server watchlist and keeps every sealed item, custody entry, registry entry and map element', async () => {
    await seedCase();
    await caseStore.upsertRegistry({ platform: 'facebook', observedAt: '2026-12-05T19:40:00.000Z', incident: 'distribution',
      label: 'observed', evidenceIds: [], includeIn: ['pcsw'] });
    const net = stubApi();
    await optIn();
    const before = await snapshot();
    expect(await stop()).toBe(true);
    expect(net.del).toHaveBeenCalledWith('/monitoring/watch/w1');
    expect(await snapshot()).toEqual(before);
    expect(await caseStore.getMonitoring()).toMatchObject({ enabled: false, sources: [], notifications: 'off' });
  });

  it('stop still turns monitoring off when the server cannot be reached', async () => {
    await seedCase();
    stubApi();
    await optIn();
    vi.spyOn(api, 'del').mockResolvedValue({ ok: false, error: 'network' });
    expect(await stop()).toBe(false);
    expect((await caseStore.getMonitoring()).enabled).toBe(false);
  });
});

describe('T-MON-APPROVE', () => {
  async function withAlert() {
    await seedCase();
    stubApi();
    await optIn();
    expect(await fetchAlerts()).toBe(1);
    expect(await fetchAlerts()).toBe(0); // the same alert is never stored twice
    return snapshot();
  }

  it('Add to my case writes exactly: a link item, an Observed entry, a node, a Matching copy edge, custody match_approved', async () => {
    const before = await withAlert();
    const heard = vi.fn();
    const off = bus.on('alert:approved', heard);
    const evidenceId = await approve(ALERT.id);
    off();
    const after = await snapshot();

    const newEvidence = after.evidence.filter((e) => !before.evidence.some((b) => b.id === e.id));
    expect(newEvidence).toHaveLength(1);
    expect(newEvidence[0]).toMatchObject({ id: evidenceId, kind: 'link', source: 'monitoring', phash: MATCH, context: { url: ALERT.url } });
    expect(newEvidence[0].blobId).toBeUndefined(); // no picture, ever

    expect(after.registry.length - before.registry.length).toBe(1);
    expect(after.registry.at(-1)).toMatchObject({ label: 'observed', postUrl: ALERT.url, evidenceIds: [evidenceId] });

    expect(after.graph.nodes.length - before.graph.nodes.length).toBe(1);
    const node = after.graph.nodes.find((n) => n.url === ALERT.url)!;
    expect(node).toMatchObject({ evidenceId, simulated: true });
    expect(after.graph.edges).toEqual([expect.objectContaining({ from: 'page', to: node.id, label: 'matching_copy', hamming: 2 })]);

    const custody = after.custody.slice(before.custody.length).map((c) => c.action);
    expect(custody).toEqual(['sealed', 'match_approved']); // `sealed` is written by addEvidence itself
    expect((await caseStore.verifyCustody()).ok).toBe(true);

    expect((await caseStore.listAlerts())[0].status).toBe('approved');
    expect(heard).toHaveBeenCalledWith({ alertId: ALERT.id, evidenceId });
    await expect(approve(ALERT.id)).rejects.toThrow(); // decided once, never twice
  });

  it('Not mine writes nothing but the dismissal', async () => {
    const before = await withAlert();
    await dismiss(ALERT.id);
    expect(await snapshot()).toEqual(before);
    expect(((await caseStore.listAlerts())[0] as MonitoringAlert).status).toBe('dismissed');
  });

  it('when the registry refuses the entry, nothing at all is written and the alert stays pending', async () => {
    const before = await withAlert();
    const registry = manifests.find((m) => m.id === 'registry')!.api as { validateEntry: () => string[] };
    vi.spyOn(registry, 'validateEntry').mockReturnValue(['url']);
    await expect(approve(ALERT.id)).rejects.toBeInstanceOf(RegistryRejected);
    expect(await snapshot()).toEqual(before);
    expect((await caseStore.listAlerts())[0].status).toBe('pending_review');
  });

  it('a post already in the case never comes back as an alert', async () => {
    await seedCase();
    stubApi();
    vi.spyOn(api, 'get').mockResolvedValue({ ok: true, status: 200, data: [{ ...ALERT, url: 'https://facebook.com/fake.page.demo/posts/101' }] });
    await optIn();
    expect(await fetchAlerts()).toBe(0);
  });
});
