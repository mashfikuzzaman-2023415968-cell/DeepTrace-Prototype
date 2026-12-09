/**
 * The spread flow (FR-5.5, 5.6, 5.9; spec 8.2, 5.3 beat 3): look up a public Telegram link, seal it and put it on the
 * map, find related posts **only in the channels this case already links**, add a link by hand. Reads and writes
 * only through `caseStore`; talks to the server only through `core/api.ts`, with links, channel names and pHashes.
 * The child stop (FR-5.9) runs before every step: with an under-18 answer, nothing is looked up or written.
 */
import { api } from '@/core/api';
import type { DistEdge, DistNode, EvidenceItem, Hex, RegistryEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import {
  channelOf, earliest, edge, forwardEdges, linkNode, linkNodeId, matchingEdge, notOnMap, postNode, postNodeId, type TgPost,
} from './graph';

/** What the spread module keeps in `case.ext.spread` (spec 3.2: module data lives in the case's ext slot). */
export interface SpreadExt {
  nodePhash: Record<string, Hex>; // node id → the pHash the server gave for that post
  forwardedFrom: Record<string, string>; // node id → the channel the platform says it was forwarded from
  ungrouped: string[]; // evidence ids the person took out of a "likely the same" group
}
const EMPTY: SpreadExt = { nodePhash: {}, forwardedFrom: {}, ungrouped: [] };

/** Thrown when the case involves someone under 18: all processing stops (FR-5.9). The screen goes to the child path. */
export class ChildStop extends Error {
  constructor() {
    super('child stop');
    this.name = 'ChildStop';
  }
}

/** Stops here, before any lookup or write, when the person said (now or at intake) someone under 18 is involved. */
function childStop(): void {
  if (useUi.getState().under18) throw new ChildStop();
}

/** The module's own data in the case, with defaults for a case that has none yet. */
export async function readExt(): Promise<SpreadExt> {
  return { ...EMPTY, ...(await caseStore.getExt<Partial<SpreadExt>>('spread')) };
}

/** Writes a change to the module's own data. */
async function patchExt(patch: Partial<SpreadExt>): Promise<void> {
  await caseStore.setExt<SpreadExt>('spread', { ...(await readExt()), ...patch });
}

/** True for a public Telegram post link, the shape the server accepts (spec 4.5). */
export function isTelegramPost(url: string): boolean {
  return /^https:\/\/t\.me\/[A-Za-z0-9_]{4,32}\/\d+$/.test(url.trim());
}

/** True for any public web link (the "add by hand" field). */
export function isWebLink(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.');
  } catch {
    return false;
  }
}

/** The answer to a lookup: the post, or why there is none. */
export type Lookup = { ok: true; post: TgPost } | { ok: false; reason: 'shape' | 'notFound' | 'offline' };

/** Looks a public post up (`POST /api/telegram/resolve`). Sends only the link. */
export async function lookUp(url: string): Promise<Lookup> {
  childStop();
  if (!isTelegramPost(url)) return { ok: false, reason: 'shape' };
  const r = await api.post<TgPost>('/telegram/resolve', { url: url.trim() });
  if (r.ok) return { ok: true, post: r.data };
  return { ok: false, reason: r.status === 422 ? 'shape' : r.status === 404 ? 'notFound' : 'offline' };
}

/** The pHash of a node: the one the server gave, else the pHash of the sealed item it belongs to (S1's seed). */
function phashFinder(ext: SpreadExt, evidence: EvidenceItem[]) {
  return (n: DistNode): Hex | undefined => ext.nodePhash[n.id] ?? evidence.find((e) => e.id === n.evidenceId)?.phash;
}

/** Adds an `observed` registry entry for a channel the case has not listed yet (spec 8.2; FR-14.2 one label). */
async function registerChannel(channel: string, postUrl: string, observedAt: string, evidenceIds: string[]): Promise<void> {
  const known = (await caseStore.listRegistry()).some((r) => r.platform === 'telegram' && r.username?.toLowerCase() === channel.toLowerCase());
  if (known) return;
  await caseStore.upsertRegistry({
    username: channel, profileUrl: `https://t.me/${channel}`, postUrl, platform: 'telegram', observedAt,
    incident: 'distribution', label: 'observed', evidenceIds, includeIn: [],
  });
}

/** Writes new nodes and edges, keeping edges only when both ends are on the map. */
async function save(nodes: DistNode[], edges: DistEdge[]): Promise<void> {
  if (nodes.length) await caseStore.upsertNodes(nodes);
  if (edges.length) await caseStore.upsertEdges(edges);
}

/**
 * "Seal this link and add it to the map": a link-only evidence item (custody `sealed`, no pixels), the post's node,
 * the Observed forward edges its "forwarded from" gives, and an `observed` registry entry for a new channel.
 * Pasting a post that is already on the map changes nothing and returns its node.
 */
export async function sealPost(post: TgPost): Promise<DistNode> {
  childStop();
  const c = await caseStore.getActiveCase();
  if (!c) throw new Error('no active case');
  const { nodes } = await caseStore.getGraph();
  const existing = nodes.find((n) => n.id === postNodeId(c.id, post.channel, post.post));
  if (existing) return existing;

  const url = `https://t.me/${post.channel}/${post.post}`;
  const now = new Date().toISOString();
  const item = await caseStore.addEvidence({
    kind: 'link', source: 'link_intake', nsfw: 'not_run',
    context: { url, platform: 'telegram', account: post.channel, firstSeenAt: post.postedAt },
  });
  const node = postNode(c.id, post, now, item.id);
  const ext = await readExt();
  const forwardedFrom = post.forwardedFrom ? { ...ext.forwardedFrom, [node.id]: post.forwardedFrom } : ext.forwardedFrom;
  await patchExt({ nodePhash: { ...ext.nodePhash, [node.id]: post.phash }, forwardedFrom });
  await save([node], forwardEdges(c.id, [...nodes, node], node, forwardedFrom));
  await registerChannel(post.channel, url, post.postedAt, [item.id]);
  return node;
}

/** What "find related" did. */
export type Related =
  | { ok: true; added: DistNode[] }
  | { ok: false; reason: 'needPicture' | 'noChannels' | 'offline' };

/** The channels the case already links to: its Telegram posts on the map and its sealed Telegram links. */
export async function linkedChannels(): Promise<string[]> {
  const [{ nodes }, evidence] = await Promise.all([caseStore.getGraph(), caseStore.listEvidence()]);
  const fromEvidence = evidence.flatMap((e) => {
    const m = /^https:\/\/t\.me\/([A-Za-z0-9_]{4,32})\/\d+$/.exec(e.context.url ?? '');
    return m ? [m[1].toLowerCase()] : [];
  });
  return [...new Set([...nodes.flatMap((n) => channelOf(n) ?? []), ...fromEvidence])].sort();
}

/**
 * "Find related posts in the channels linked to this case" (`POST /api/telegram/related`). Sends only the case's own
 * sealed pHashes and the channels it already links (the anchor: nothing is crawled). New posts join the map with a
 * Matching copy edge from the earliest-observed node within HAMMING_LIKELY, plus any Observed forward edge.
 */
export async function findRelated(): Promise<Related> {
  childStop();
  const c = await caseStore.getActiveCase();
  if (!c) throw new Error('no active case');
  const evidence = await caseStore.listEvidence();
  const phashes = [...new Set(evidence.flatMap((e) => (e.phash ? [e.phash] : [])))];
  if (!phashes.length) return { ok: false, reason: 'needPicture' };
  const channels = await linkedChannels();
  if (!channels.length) return { ok: false, reason: 'noChannels' };

  const r = await api.post<TgPost[]>('/telegram/related', { phashes, channels });
  if (!r.ok) return { ok: false, reason: 'offline' };
  childStop(); // the answer may arrive after the person said someone under 18 is involved: write nothing then

  const { nodes } = await caseStore.getGraph();
  const ext = await readExt();
  const now = new Date().toISOString();
  const map = [...nodes];
  const added: DistNode[] = [];
  const edges: DistEdge[] = [];
  for (const post of notOnMap(c.id, r.data, nodes)) {
    const node = postNode(c.id, post, now); // found, not sealed: no evidence item until the person seals the link
    ext.nodePhash[node.id] = post.phash;
    if (post.forwardedFrom) ext.forwardedFrom[node.id] = post.forwardedFrom;
    const copy = matchingEdge(c.id, map, node, phashFinder(ext, evidence));
    if (copy) edges.push(copy);
    edges.push(...forwardEdges(c.id, [...map, node], node, ext.forwardedFrom));
    map.push(node);
    added.push(node);
  }
  await patchExt({ nodePhash: ext.nodePhash, forwardedFrom: ext.forwardedFrom });
  await save(added, edges);
  for (const n of added) await registerChannel(channelOf(n)!, n.url!, n.postedAt ?? now, []);
  return { ok: true, added };
}

/**
 * "A link you saw yourself": a link evidence item, a page or post node, and a Survivor-reported edge from the node the
 * person picked (default: the earliest observed). Not simulated: it is what they saw.
 */
export async function addByHand(url: string, fromId?: string): Promise<DistNode> {
  childStop();
  if (!isWebLink(url)) throw new Error('not a web link');
  const c = await caseStore.getActiveCase();
  if (!c) throw new Error('no active case');
  const { nodes } = await caseStore.getGraph();
  const id = linkNodeId(c.id, url);
  const existing = nodes.find((n) => n.id === id);
  if (existing) return existing;

  const now = new Date().toISOString();
  const draft = linkNode(c.id, url, now);
  const item = await caseStore.addEvidence({
    kind: 'link', source: 'survivor', nsfw: 'not_run', context: { url: draft.url, platform: draft.platform, firstSeenAt: now },
  });
  const node = { ...draft, evidenceId: item.id };
  const from = nodes.find((n) => n.id === fromId) ?? earliest(nodes);
  await save([node], from ? [edge(c.id, from.id, node.id, 'survivor_reported')] : []);
  const entry: Omit<RegistryEntry, 'caseId' | 'id'> = {
    platform: node.platform, observedAt: now, incident: 'distribution', label: 'observed', evidenceIds: [item.id], includeIn: [],
    ...(node.kind === 'page' ? { profileUrl: node.url } : { postUrl: node.url }),
  };
  await caseStore.upsertRegistry(entry);
  return node;
}

/** Takes an item out of its "likely the same" group, or puts it back (FR-5.1: the person can ungroup). */
export async function setUngrouped(evidenceId: string, out: boolean): Promise<string[]> {
  const ext = await readExt();
  const ungrouped = out ? [...new Set([...ext.ungrouped, evidenceId])] : ext.ungrouped.filter((id) => id !== evidenceId);
  await patchExt({ ungrouped });
  return ungrouped;
}
