// The spread flow through the real encrypted store (fake-indexeddb), with the server's answers stubbed by the
// fixture posts of spec 5.3. T-CHILDSTOP (spec 9.1, FR-5.9): with an under-18 answer nothing is looked up or written.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, type ApiResult } from '@/core/api';
import { demoHash, type DemoHashKey } from '@/core/demo/hashes';
import { useUi } from '@/core/state/ui';
import { caseStore, session } from '@/core/store';
import type { TgPost } from './graph';
import { addByHand, ChildStop, findRelated, linkedChannels, lookUp, readExt, sealPost, setUngrouped } from './spread';

const h = (k: DemoHashKey) => demoHash(k)!;
const post = (channel: string, n: number, postedAt: string, key: DemoHashKey, forwardedFrom?: string): TgPost => ({
  channel, post: n, postedAt, views: 100, phash: h(key), simulated: true, ...(forwardedFrom ? { forwardedFrom } : {}),
});
const POSTS: Record<string, TgPost> = {
  'https://t.me/demo_dhaka_gossip/412': post('demo_dhaka_gossip', 412, '2026-11-02T18:20:00.000Z', 'B_origin'),
  'https://t.me/demo_campus_talk/77': post('demo_campus_talk', 77, '2026-11-02T21:05:00.000Z', 'B_origin', 'demo_dhaka_gossip'),
  'https://t.me/demo_city_updates/1305': post('demo_city_updates', 1305, '2026-11-03T07:40:00.000Z', 'B_copy1', 'demo_campus_talk'),
};
const P1311 = post('demo_city_updates', 1311, '2026-11-05T11:00:00.000Z', 'B_copy2');
const NIGHT58 = post('demo_night_feed', 58, '2026-11-04T23:15:00.000Z', 'B_copy2');

/** The server, stubbed: resolve answers the three posts; related answers by the channels it is given (like the fixtures). */
function stubServer() {
  return vi.spyOn(api, 'post').mockImplementation(async (path: string, body: unknown): Promise<ApiResult<never>> => {
    const b = body as { url?: string; channels?: string[] };
    if (path === '/telegram/resolve') {
      const p = POSTS[b.url!];
      return (p ? { ok: true, status: 200, data: p } : { ok: false, status: 404, error: 'http' }) as ApiResult<never>;
    }
    const all = [...Object.values(POSTS), P1311, NIGHT58];
    return { ok: true, status: 200, data: all.filter((p) => b.channels!.includes(p.channel)) } as ApiResult<never>;
  });
}

beforeEach(async () => {
  await caseStore.wipeAll();
  useUi.setState({ under18: false });
  await session.setPin('2468');
  await caseStore.createCase('bn');
  // S5's sealed screenshot: the case's one pHash (B_origin).
  await caseStore.addEvidence({ kind: 'screenshot', source: 'survivor', nsfw: 'safe', phash: h('B_origin'), sha256: 'a'.repeat(64), context: {} });
});
afterEach(() => {
  vi.restoreAllMocks();
  session.lock();
});

async function pasteAll() {
  for (const url of Object.keys(POSTS)) {
    const r = await lookUp(url);
    if (!r.ok) throw new Error(r.reason);
    await sealPost(r.post);
  }
}

describe('beat 3 through the store', () => {
  it('ends with 5 nodes, 4 edges, one observed registry entry per channel, and sends only links, channels and pHashes', async () => {
    const server = stubServer();
    await pasteAll();
    const related = await findRelated();
    expect(related.ok && related.added.map((n) => n.label)).toEqual(['demo_city_updates/1311']); // 412, 77, 1305 dropped
    await addByHand('https://facebook.com/fake.page.demo');

    const { nodes, edges } = await caseStore.getGraph();
    expect(nodes).toHaveLength(5);
    expect(edges.map((e) => e.label).sort()).toEqual(['matching_copy', 'observed_forward', 'observed_forward', 'survivor_reported']);
    expect(nodes.some((n) => n.label.includes('demo_night_feed'))).toBe(false);

    const registry = await caseStore.listRegistry();
    expect(registry.filter((r) => r.platform === 'telegram').map((r) => r.username).sort()).toEqual(['demo_campus_talk', 'demo_city_updates', 'demo_dhaka_gossip']);
    expect(registry.every((r) => r.label === 'observed')).toBe(true);

    // What left the phone: the three links, then exactly the case's pHash and its three channels.
    const related_ = server.mock.calls.find(([path]) => path === '/telegram/related')!;
    expect(related_[1]).toEqual({ phashes: [h('B_origin')], channels: ['demo_campus_talk', 'demo_city_updates', 'demo_dhaka_gossip'] });
    expect(JSON.stringify(server.mock.calls)).not.toMatch(/data:|blob|sha256/i);
  });

  it('seals each pasted link as a link-only item with custody, and a second paste changes nothing', async () => {
    stubServer();
    await pasteAll();
    const r = await lookUp('https://t.me/demo_dhaka_gossip/412');
    if (r.ok) await sealPost(r.post);
    const links = (await caseStore.listEvidence()).filter((e) => e.kind === 'link');
    expect(links).toHaveLength(3);
    expect(links.every((e) => !e.blobId && !e.sha256 && e.source === 'link_intake')).toBe(true); // no pixels, no file
    expect((await caseStore.listCustody()).filter((e) => e.action === 'sealed')).toHaveLength(4); // the screenshot + 3 links
    expect((await caseStore.getGraph()).nodes).toHaveLength(3);
  });

  it('gives a pasted post the same lines as a found one (1311 pasted, not found, still gets its Matching copy)', async () => {
    stubServer();
    await pasteAll();
    await sealPost(P1311);
    const { edges } = await caseStore.getGraph();
    const copy = edges.find((e) => e.label === 'matching_copy');
    expect(copy && { from: copy.from.endsWith('demo_dhaka_gossip-412'), to: copy.to.endsWith('demo_city_updates-1311'), hamming: copy.hamming })
      .toEqual({ from: true, to: true, hamming: 6 });
    expect(edges.map((e) => e.label).sort()).toEqual(['matching_copy', 'observed_forward', 'observed_forward']);
  });

  it('finds nothing to send without a sealed picture or a linked channel', async () => {
    const server = stubServer();
    expect(await findRelated()).toEqual({ ok: false, reason: 'noChannels' });
    await caseStore.wipeAll();
    await session.setPin('2468');
    await caseStore.createCase('bn');
    expect(await findRelated()).toEqual({ ok: false, reason: 'needPicture' });
    expect(server).not.toHaveBeenCalled();
  });

  it('reads the channels already linked from the map and from sealed links', async () => {
    stubServer();
    await caseStore.addEvidence({ kind: 'link', source: 'survivor', nsfw: 'not_run', context: { url: 'https://t.me/Demo_Dhaka_Gossip/412' } });
    expect(await linkedChannels()).toEqual(['demo_dhaka_gossip']);
  });

  it('answers a bad link without a request, and tells not found from offline', async () => {
    const server = stubServer();
    expect(await lookUp('https://example.com/demo_dhaka_gossip/412')).toEqual({ ok: false, reason: 'shape' });
    expect(server).not.toHaveBeenCalled();
    expect(await lookUp('https://t.me/demo_dhaka_gossip/999')).toEqual({ ok: false, reason: 'notFound' });
    server.mockResolvedValueOnce({ ok: false, error: 'network' });
    expect(await lookUp('https://t.me/demo_dhaka_gossip/412')).toEqual({ ok: false, reason: 'offline' });
  });

  it('keeps ungrouped items in the case', async () => {
    await setUngrouped('ev-1', true);
    expect((await readExt()).ungrouped).toEqual(['ev-1']);
    await setUngrouped('ev-1', false);
    expect((await readExt()).ungrouped).toEqual([]);
  });
});

describe('T-CHILDSTOP (FR-5.9)', () => {
  it('with an under-18 answer, nothing is looked up, sealed, searched or added', async () => {
    const server = stubServer();
    useUi.setState({ under18: true });
    await expect(lookUp('https://t.me/demo_dhaka_gossip/412')).rejects.toBeInstanceOf(ChildStop);
    await expect(sealPost(POSTS['https://t.me/demo_dhaka_gossip/412'])).rejects.toBeInstanceOf(ChildStop);
    await expect(findRelated()).rejects.toBeInstanceOf(ChildStop);
    await expect(addByHand('https://facebook.com/fake.page.demo')).rejects.toBeInstanceOf(ChildStop);
    expect(server).not.toHaveBeenCalled();
    expect((await caseStore.getGraph()).nodes).toEqual([]);
    expect(await caseStore.listRegistry()).toEqual([]);
    expect((await caseStore.listEvidence()).filter((e) => e.kind === 'link')).toEqual([]);
  });

  it('stops even when the answer arrives after the person said someone under 18 is involved', async () => {
    const server = stubServer();
    await pasteAll();
    server.mockImplementationOnce(async () => {
      useUi.setState({ under18: true }); // the toggle is turned on while the request is out
      return { ok: true, status: 200, data: [P1311] } as ApiResult<never>;
    });
    await expect(findRelated()).rejects.toBeInstanceOf(ChildStop);
    expect((await caseStore.getGraph()).nodes).toHaveLength(3); // 1311 was not added
  });
});
