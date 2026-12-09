// T-EDGES (spec 9.1, 5.3 "Beat 3 as data"): forwardedFrom gives Observed forward, a pHash within 10 gives Matching
// copy from the earliest-observed close node, a hand-added link gives Survivor-reported. Beat 3 ends with exactly
// 5 nodes and 4 edges, and no node is ever a channel.
import { describe, expect, it } from 'vitest';
import type { DistEdge, DistNode } from '@/core/contracts';
import { demoHash, type DemoHashKey } from '@/core/demo/hashes';
import {
  byObserved, channelOf, earliest, edge, forwardEdges, layers, linkNode, matchingEdge, notOnMap, platformOf, postNode, type TgPost,
} from './graph';

const CASE = 'c1';
const NOW = '2026-12-09T10:00:00.000Z';
const h = (k: DemoHashKey) => demoHash(k)!;
const post = (channel: string, n: number, postedAt: string, key: DemoHashKey, forwardedFrom?: string): TgPost => ({
  channel, post: n, postedAt, views: 100, phash: h(key), simulated: true, ...(forwardedFrom ? { forwardedFrom } : {}),
});
// The fixture posts of spec 5.3 (the server's channels.json), as the client receives them.
const P412 = post('demo_dhaka_gossip', 412, '2026-11-02T18:20:00.000Z', 'B_origin');
const P77 = post('demo_campus_talk', 77, '2026-11-02T21:05:00.000Z', 'B_origin', 'demo_dhaka_gossip');
const P1305 = post('demo_city_updates', 1305, '2026-11-03T07:40:00.000Z', 'B_copy1', 'demo_campus_talk');
const P1311 = post('demo_city_updates', 1311, '2026-11-05T11:00:00.000Z', 'B_copy2');

/** Beat 3 step by step, with the same functions the flow uses; returns the final map. */
function beat3() {
  const nodes: DistNode[] = [];
  const edges: DistEdge[] = [];
  const phash: Record<string, string> = {};
  const fwd: Record<string, string> = {};
  const add = (p: TgPost) => {
    const n = postNode(CASE, p, NOW);
    phash[n.id] = p.phash;
    if (p.forwardedFrom) fwd[n.id] = p.forwardedFrom;
    const copy = matchingEdge(CASE, nodes, n, (x) => phash[x.id]);
    return { n, copy };
  };
  for (const p of [P412, P77, P1305]) { // pasted and sealed: forwards only
    const { n } = add(p);
    edges.push(...forwardEdges(CASE, [...nodes, n], n, fwd));
    nodes.push(n);
  }
  // "Find related": the server answers every post of the three channels within 10 bits; the client drops those on the map.
  const fresh = notOnMap(CASE, [P412, P77, P1305, P1311], nodes);
  expect(fresh.map((p) => p.post)).toEqual([1311]);
  for (const p of fresh) {
    const { n, copy } = add(p);
    if (copy) edges.push(copy);
    edges.push(...forwardEdges(CASE, [...nodes, n], n, fwd));
    nodes.push(n);
  }
  // The caseworker adds the Facebook page by hand, from the earliest-seen node (the default).
  const page = linkNode(CASE, 'https://facebook.com/fake.page.demo', NOW);
  edges.push(edge(CASE, earliest(nodes)!.id, page.id, 'survivor_reported'));
  nodes.push(page);
  return { nodes, edges };
}

const name = (id: string) => id.replace(`${CASE}-tg-`, '').replace(`${CASE}-link-`, '');

describe('T-EDGES: beat 3 as data (spec 5.3)', () => {
  it('gives exactly 5 nodes and 4 edges with the three labels', () => {
    const { nodes, edges } = beat3();
    expect(nodes).toHaveLength(5);
    expect(edges).toHaveLength(4);
    expect(edges.map((e) => [name(e.from), name(e.to), e.label, e.hamming])).toEqual([
      ['demo_dhaka_gossip-412', 'demo_campus_talk-77', 'observed_forward', undefined],
      ['demo_campus_talk-77', 'demo_city_updates-1305', 'observed_forward', undefined],
      ['demo_dhaka_gossip-412', 'demo_city_updates-1311', 'matching_copy', 6],
      ['demo_dhaka_gossip-412', 'https://facebook.com/fake.page.demo', 'survivor_reported', undefined],
    ]);
  });

  it('never makes a channel node: posts and pages only, the channel is a subtitle', () => {
    const { nodes } = beat3();
    expect(nodes.map((n) => n.kind)).toEqual(['post', 'post', 'post', 'post', 'page']);
    expect(nodes.slice(0, 4).map(channelOf)).toEqual(['demo_dhaka_gossip', 'demo_campus_talk', 'demo_city_updates', 'demo_city_updates']);
    expect(nodes.slice(0, 4).every((n) => n.simulated)).toBe(true); // fictional channels
    expect(nodes[4]).toMatchObject({ platform: 'facebook', simulated: false }); // what the person saw
  });

  it('marks 412 as the earliest observed (never "the origin")', () => {
    expect(name(earliest(beat3().nodes)!.id)).toBe('demo_dhaka_gossip-412');
  });

  it('lays the map out in rows where every edge points down', () => {
    const { nodes, edges } = beat3();
    const rows = layers(nodes, edges);
    expect(rows.map((r) => r.map((n) => name(n.id)))).toEqual([
      ['demo_dhaka_gossip-412'],
      ['demo_campus_talk-77', 'demo_city_updates-1311', 'https://facebook.com/fake.page.demo'],
      ['demo_city_updates-1305'],
    ]);
  });
});

describe('the edge rules', () => {
  it('a forward arriving before its source still joins up when the source is pasted', () => {
    const fwd: Record<string, string> = {};
    const n77 = postNode(CASE, P77, NOW);
    fwd[n77.id] = 'demo_dhaka_gossip';
    expect(forwardEdges(CASE, [n77], n77, fwd)).toEqual([]); // nothing to point at yet
    const n412 = postNode(CASE, P412, NOW);
    expect(forwardEdges(CASE, [n77, n412], n412, fwd).map((e) => [name(e.from), name(e.to)])).toEqual([['demo_dhaka_gossip-412', 'demo_campus_talk-77']]);
  });

  it('a pHash further than 10 bits gives no Matching copy edge', () => {
    const a = postNode(CASE, P412, NOW);
    const far = postNode(CASE, post('demo_night_feed', 61, '2026-11-04T23:40:00.000Z', 'U_unrelated1'), NOW);
    expect(matchingEdge(CASE, [a], far, (n) => (n.id === a.id ? h('B_origin') : h('U_unrelated1')))).toBeUndefined();
  });

  it('writing an edge twice gives the same id (no duplicates in the store)', () => {
    expect(edge(CASE, 'a', 'b', 'matching_copy', 3).id).toBe(edge(CASE, 'a', 'b', 'matching_copy', 3).id);
  });

  it('reads platform and kind from a link added by hand', () => {
    expect(platformOf('https://www.facebook.com/x')).toBe('facebook');
    expect(platformOf('https://example.org/a')).toBe('website');
    expect(linkNode(CASE, 'https://facebook.com/fake.page.demo/posts/101', NOW).kind).toBe('post');
    expect(linkNode(CASE, 'https://facebook.com/fake.page.demo/', NOW).kind).toBe('page');
  });

  it('orders by the platform time when known, else by when it was first seen', () => {
    const n412 = postNode(CASE, P412, NOW);
    const page = linkNode(CASE, 'https://facebook.com/fake.page.demo', '2026-10-01T00:00:00.000Z');
    expect([n412, page].sort(byObserved).map((n) => n.kind)).toEqual(['page', 'post']);
  });
});
