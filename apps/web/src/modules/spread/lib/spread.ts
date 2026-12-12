/**
 * The spread flow (FR-5.5, 5.6, 5.9; spec 8.2, 5.3 beat 3): look up a public Telegram link, seal it and put it on the
 * map, find related posts **only in the channels this case already links**, add a link by hand. Reads and writes
 * only through `caseStore`; talks to the server only through `core/api.ts`, with links, channel names and pHashes.
 * The child stop (FR-5.9) runs before every step: with an under-18 answer, nothing is looked up or written.
 * Each step reads every store table it needs once (the store decrypts on every read).
 */
import { api } from '@/core/api';
import type { Case, DiscoverMatch, DistEdge, DistNode, EvidenceItem, Hex, RegistryEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { saveRegistryEntry } from './registryWrite';
import {
  channelOf, earliest, edge, forwardEdges, linkNode, linkNodeId, matchingEdge, notOnMap, observedAt, postNode, postNodeId,
  registryFor, tgChannel, type TgPost,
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

/** The module's data in a case already read, with defaults for a case that has none yet. */
function extOf(c: Case): SpreadExt {
  const own = (c.ext.spread ?? {}) as Partial<SpreadExt>;
  return { nodePhash: { ...own.nodePhash }, forwardedFrom: { ...own.forwardedFrom }, ungrouped: [...(own.ungrouped ?? EMPTY.ungrouped)] };
}

/** The active case, or an error: every write needs one. */
async function activeCase(): Promise<Case> {
  const c = await caseStore.getActiveCase();
  if (!c) throw new Error('no active case');
  return c;
}

/** The module's own data in the active case. */
export async function readExt(): Promise<SpreadExt> {
  return extOf(await activeCase());
}

/** True for a public Telegram post link, the shape the server accepts (spec 4.5). */
export function isTelegramPost(url: string): boolean {
  return tgChannel(url.trim()) !== undefined;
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

/**
 * The registry entry for a channel the case has not listed yet (`observed`, spec 8.2; FR-14.2 one label), or nothing.
 * `known` is the registry as read, plus what this step already added.
 */
function channelEntry(known: RegistryEntry[], channel: string, postUrl: string, observedAt: string, evidenceIds: string[]) {
  if (registryFor(channel, known)) return undefined;
  const entry: Omit<RegistryEntry, 'caseId' | 'id'> = {
    username: channel, profileUrl: `https://t.me/${channel}`, postUrl, platform: 'telegram', observedAt,
    incident: 'distribution', label: 'observed', evidenceIds, includeIn: [],
  };
  known.push({ ...entry, id: '', caseId: '' }); // only for the check above; the store gives the real ids
  return entry;
}

/** Writes new nodes and edges. */
async function save(nodes: DistNode[], edges: DistEdge[]): Promise<void> {
  await Promise.all([nodes.length && caseStore.upsertNodes(nodes), edges.length && caseStore.upsertEdges(edges)]);
}

/**
 * The edges of a post joining the map: Observed forward from what the platform says, else a Matching copy from the
 * earliest-observed node within HAMMING_LIKELY. The same rule wherever the post comes from (pasted or found).
 */
function postEdges(caseId: string, map: DistNode[], node: DistNode, ext: SpreadExt, evidence: EvidenceItem[]): DistEdge[] {
  const forwards = forwardEdges(caseId, [...map, node], node, ext.forwardedFrom);
  if (forwards.some((e) => e.to === node.id)) return forwards;
  const copy = matchingEdge(caseId, map, node, phashFinder(ext, evidence));
  return copy ? [copy, ...forwards] : forwards;
}

/**
 * "Seal this link and add it to the map": a link-only evidence item (custody `sealed`, no pixels), the post's node,
 * its edges, and an `observed` registry entry for a new channel. Pasting a post already on the map changes nothing
 * and returns its node.
 */
export async function sealPost(post: TgPost): Promise<DistNode> {
  childStop();
  const [c, { nodes }, evidence, registry] = await Promise.all([
    activeCase(), caseStore.getGraph(), caseStore.listEvidence(), caseStore.listRegistry(),
  ]);
  const existing = nodes.find((n) => n.id === postNodeId(c.id, post.channel, post.post));
  if (existing) return existing;

  const url = `https://t.me/${post.channel}/${post.post}`;
  const item = await caseStore.addEvidence({
    kind: 'link', source: 'link_intake', nsfw: 'not_run',
    context: { url, platform: 'telegram', account: post.channel, firstSeenAt: post.postedAt },
  });
  const node = postNode(c.id, post, new Date().toISOString(), item.id);
  const ext = extOf(c);
  ext.nodePhash[node.id] = post.phash;
  if (post.forwardedFrom) ext.forwardedFrom[node.id] = post.forwardedFrom;
  const entry = channelEntry(registry, post.channel, url, post.postedAt, [item.id]);
  await caseStore.setExt('spread', ext);
  await save([node], postEdges(c.id, nodes, node, ext, evidence));
  if (entry) await saveRegistryEntry(entry);
  return node;
}

/** What "find related" did. */
export type Related =
  | { ok: true; added: DistNode[] }
  | { ok: false; reason: 'needPicture' | 'noChannels' | 'offline' };

/** The channels a case links to: its Telegram posts on the map and its sealed Telegram links. */
export function channelsOf(nodes: DistNode[], evidence: EvidenceItem[]): string[] {
  const all = [...nodes.flatMap((n) => channelOf(n) ?? []), ...evidence.flatMap((e) => tgChannel(e.context.url ?? '') ?? [])];
  return [...new Set(all)].sort();
}

/** The channels the active case already links to. */
export async function linkedChannels(): Promise<string[]> {
  const [{ nodes }, evidence] = await Promise.all([caseStore.getGraph(), caseStore.listEvidence()]);
  return channelsOf(nodes, evidence);
}

/**
 * "Find related posts in the channels linked to this case" (`POST /api/telegram/related`). Sends only the case's own
 * sealed pHashes and the channels it already links (the anchor: nothing is crawled). New posts join the map with the
 * same edge rule as a pasted post.
 */
export async function findRelated(): Promise<Related> {
  childStop();
  const [c, { nodes }, evidence, registry] = await Promise.all([
    activeCase(), caseStore.getGraph(), caseStore.listEvidence(), caseStore.listRegistry(),
  ]);
  const phashes = [...new Set(evidence.flatMap((e) => (e.phash ? [e.phash] : [])))];
  if (!phashes.length) return { ok: false, reason: 'needPicture' };
  const channels = channelsOf(nodes, evidence);
  if (!channels.length) return { ok: false, reason: 'noChannels' };

  const r = await api.post<TgPost[]>('/telegram/related', { phashes, channels });
  if (!r.ok) return { ok: false, reason: 'offline' };
  childStop(); // the answer may arrive after the person said someone under 18 is involved: write nothing then

  // Single person, single tab: the map read above is still the map (the screen waits for this step to finish).
  const ext = extOf(c);
  const now = new Date().toISOString();
  const map = [...nodes];
  const added: DistNode[] = [];
  const edges: DistEdge[] = [];
  const entries: Omit<RegistryEntry, 'caseId' | 'id'>[] = [];
  for (const post of notOnMap(c.id, r.data, nodes)) {
    const node = postNode(c.id, post, now); // found, not sealed: no evidence item until the person seals the link
    ext.nodePhash[node.id] = post.phash;
    if (post.forwardedFrom) ext.forwardedFrom[node.id] = post.forwardedFrom;
    edges.push(...postEdges(c.id, map, node, ext, evidence));
    const entry = channelEntry(registry, post.channel, node.url!, post.postedAt, []);
    if (entry) entries.push(entry);
    map.push(node);
    added.push(node);
  }
  await caseStore.setExt('spread', ext);
  await save(added, edges);
  for (const e of entries) await saveRegistryEntry(e);
  return { ok: true, added };
}

/**
 * "A link you saw yourself": a link evidence item, a page or post node, and a Survivor-reported edge from the node the
 * person picked (default: the earliest observed). Not simulated: it is what they saw.
 */
export async function addByHand(url: string, fromId?: string): Promise<DistNode> {
  childStop();
  if (!isWebLink(url)) throw new Error('not a web link');
  const [c, { nodes }] = await Promise.all([activeCase(), caseStore.getGraph()]);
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
  await saveRegistryEntry({
    platform: node.platform, observedAt: now, incident: 'distribution', label: 'observed', evidenceIds: [item.id], includeIn: [],
    ...(node.kind === 'page' ? { profileUrl: node.url } : { postUrl: node.url }),
  });
  return node;
}

/** Takes an item out of its "likely the same" group, or puts it back (FR-5.1: the person can ungroup). */
export async function setUngrouped(evidenceId: string, out: boolean): Promise<string[]> {
  const ext = await readExt();
  const ungrouped = out ? [...new Set([...ext.ungrouped, evidenceId])] : ext.ungrouped.filter((id) => id !== evidenceId);
  await caseStore.setExt('spread', { ...ext, ungrouped });
  return ungrouped;
}

/** A Find copies result (CP-14, `POST /api/discover/search`): a fictional post of the authorised collection. */
type CollectionMatch = Pick<DiscoverMatch, 'id' | 'platform' | 'url' | 'handle' | 'postedAt' | 'matchType' | 'phashDistance'>;

/**
 * "Add to my case" on a Find copies result (CP-14, spec 8.6 step 3), only on the person's tap: a map node for the
 * post (simulated: the collection is fictional), one edge from the earlier of the case's earliest-observed node and the
 * new post (Matching copy for `exact`/`near`, Edited copy for `edited`), an `observed` registry entry, and a custody
 * `match_approved` entry. Adding a post already on the map changes nothing and returns its node.
 */
export async function addCollectionMatch(m: CollectionMatch, evidenceId?: string): Promise<DistNode> {
  childStop();
  const [c, { nodes }] = await Promise.all([activeCase(), caseStore.getGraph()]);
  const channel = tgChannel(m.url);
  const post = channel ? Number(m.url.split('/').pop()) : undefined;
  const id = channel && post !== undefined ? postNodeId(c.id, channel, post) : linkNodeId(c.id, m.url);
  const existing = nodes.find((n) => n.id === id);
  if (existing) return existing;

  const base = linkNode(c.id, m.url, new Date().toISOString());
  const node: DistNode = {
    ...base, id, kind: 'post', platform: m.platform, label: channel ? `${channel}/${post}` : `${m.handle} · ${base.label}`,
    postedAt: m.postedAt, simulated: true, ...(evidenceId ? { evidenceId } : {}),
  };
  const first = earliest(nodes);
  const [from, to] = !first ? [] : observedAt(node) < observedAt(first) ? [node, first] : [first, node];
  const edges = from && to
    ? [m.matchType === 'edited' ? edge(c.id, from.id, to.id, 'edited_copy') : edge(c.id, from.id, to.id, 'matching_copy', m.phashDistance)]
    : [];
  await save([node], edges);
  await saveRegistryEntry({
    platform: m.platform, username: m.handle, postUrl: m.url, observedAt: m.postedAt, incident: 'distribution',
    label: 'observed', evidenceIds: evidenceId ? [evidenceId] : [], includeIn: [],
  });
  await caseStore.appendCustody({ ...(evidenceId ? { evidenceId } : {}), action: 'match_approved', detail: `find_copies:${m.matchType}` });
  return node;
}

/** A link DeepTrace opened live and found the case's picture on (CP-15, `trace` API). Words, never proof. */
export interface TraceHit {
  url: string; status: 'likely_same' | 'possibly_edited'; title?: string; postedAt?: string; forwardedFrom?: string; phashDistance?: number;
}

/**
 * "Add to my case" on a live tracing result, only on the person's tap: a post node (not simulated: it was opened on
 * the real internet), an "observed forward" edge from the post the platform says it was forwarded from when that post
 * is on the map, otherwise a matching (or edited) copy edge from the earlier of it and the earliest observed node;
 * an `observed` registry entry and custody `match_approved`.
 */
export async function addTraceResult(h: TraceHit, evidenceId?: string): Promise<DistNode> {
  childStop();
  const [c, { nodes }] = await Promise.all([activeCase(), caseStore.getGraph()]);
  const idFor = (u: string) => { const ch = tgChannel(u); return ch ? postNodeId(c.id, ch, Number(u.split('/').pop())) : linkNodeId(c.id, u); };
  const channel = tgChannel(h.url);
  const id = idFor(h.url);
  const existing = nodes.find((n) => n.id === id);
  if (existing) return existing;

  const now = new Date().toISOString();
  const base = linkNode(c.id, h.url, now);
  const node: DistNode = {
    ...base, id, kind: 'post', label: channel ? `${channel}/${h.url.split('/').pop()}` : base.label,
    ...(h.postedAt ? { postedAt: h.postedAt } : {}), simulated: false, ...(evidenceId ? { evidenceId } : {}),
  };
  const source = h.forwardedFrom ? nodes.find((n) => n.id === idFor(h.forwardedFrom!)) : undefined;
  let edges: DistEdge[] = [];
  if (source) edges = [edge(c.id, source.id, node.id, 'observed_forward')];
  else {
    const first = earliest(nodes);
    const [from, to] = !first ? [] : observedAt(node) < observedAt(first) ? [node, first] : [first, node];
    if (from && to) edges = [h.status === 'possibly_edited' ? edge(c.id, from.id, to.id, 'edited_copy') : edge(c.id, from.id, to.id, 'matching_copy', h.phashDistance)];
  }
  await save([node], edges);
  await saveRegistryEntry({
    platform: node.platform, postUrl: h.url, observedAt: h.postedAt ?? now, incident: 'distribution',
    label: 'observed', evidenceIds: evidenceId ? [evidenceId] : [], includeIn: [],
  });
  await caseStore.appendCustody({ ...(evidenceId ? { evidenceId } : {}), action: 'match_approved', detail: `live_trace:${h.status}` });
  return node;
}
