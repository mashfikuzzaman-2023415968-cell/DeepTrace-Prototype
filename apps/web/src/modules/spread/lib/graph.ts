/**
 * The distribution map as data (spec 4.1, 5.3 "Beat 3 as data", proposal 6.8). Pure functions, no store, no network,
 * so beat 3 can be tested exactly.
 *
 * Nodes are posts and pages only: a Telegram channel is the subtitle of its posts, never a node of its own.
 * Every edge carries one evidence label: Observed forward (the platform itself shows "forwarded from"), Matching copy
 * (a pHash within HAMMING_LIKELY: "likely the same image", never proof) or Survivor-reported link (added by hand).
 */
import type { DistEdge, DistNode, EdgeLabel, Hex, Platform, RegistryEntry } from '@/core/contracts';
import { HAMMING_LIKELY, hamming } from '@/core/hash';

/** A public post as `/api/telegram/resolve` and `/related` answer it (fictional fixtures, always simulated). */
export interface TgPost {
  channel: string;
  post: number;
  postedAt: string;
  views: number;
  forwardedFrom?: string;
  phash: Hex;
  simulated: true;
}

/** Telegram channel names ignore case; ids and comparisons use the lower-case form. */
const lower = (s: string) => s.toLowerCase();

/** The node id of a Telegram post, scoped to the case so two cases (or two pastes) never share one. */
export function postNodeId(caseId: string, channel: string, post: number): string {
  return `${caseId}-tg-${lower(channel)}-${post}`;
}

/** The node id of a link added by hand. */
export function linkNodeId(caseId: string, url: string): string {
  return `${caseId}-link-${url.trim()}`;
}

/** A map node for a Telegram post. Simulated: the channels are fictional (spec 5.3). */
export function postNode(caseId: string, p: TgPost, seenAt: string, evidenceId?: string): DistNode {
  return {
    id: postNodeId(caseId, p.channel, p.post), caseId, kind: 'post', platform: 'telegram', label: `${p.channel}/${p.post}`,
    url: `https://t.me/${p.channel}/${p.post}`, postedAt: p.postedAt, firstSeenAt: seenAt, views: p.views,
    ...(evidenceId ? { evidenceId } : {}), simulated: true,
  };
}

/** The platform a web address belongs to, from its host. */
export function platformOf(url: string): Platform {
  const host = new URL(url).hostname.replace(/^(www|m|web)\./, '');
  const known: [RegExp, Platform][] = [
    [/^(facebook\.com|fb\.com)$/, 'facebook'], [/^(t\.me|telegram\.me)$/, 'telegram'], [/^instagram\.com$/, 'instagram'],
    [/^tiktok\.com$/, 'tiktok'], [/^(x\.com|twitter\.com)$/, 'x'], [/^(wa\.me|whatsapp\.com)$/, 'whatsapp'], [/^imo\.im$/, 'imo'],
  ];
  return known.find(([re]) => re.test(host))?.[1] ?? 'website';
}

/**
 * A map node for a link the survivor adds by hand. A post when the address points at one (a path with a number or
 * "posts"), otherwise a page. Not simulated: it is what the person saw.
 */
export function linkNode(caseId: string, url: string, seenAt: string, evidenceId?: string): DistNode {
  const u = new URL(url.trim());
  const path = u.pathname.replace(/\/+$/, '');
  const isPost = /\/(posts|status|p|reel|videos?|permalink)\/|\/\d+$/.test(path);
  return {
    id: linkNodeId(caseId, url), caseId, kind: isPost ? 'post' : 'page', platform: platformOf(url),
    label: `${u.hostname.replace(/^www\./, '')}${path}`, url: url.trim(), firstSeenAt: seenAt,
    ...(evidenceId ? { evidenceId } : {}), simulated: false,
  };
}

/** The channel of a public Telegram post link (the one shape the server accepts, spec 4.5), lower-cased; else undefined. */
export function tgChannel(url: string): string | undefined {
  const m = /^https:\/\/t\.me\/([A-Za-z0-9_]{4,32})\/\d+$/.exec(url);
  return m ? lower(m[1]) : undefined;
}

/** The Telegram channel a node belongs to, or undefined for anything else. */
export function channelOf(n: DistNode): string | undefined {
  return n.platform === 'telegram' && n.url ? tgChannel(n.url) : undefined;
}

/** The registry entry that lists a Telegram channel (matched without case), if any. */
export function registryFor(channel: string, registry: RegistryEntry[]): RegistryEntry | undefined {
  return registry.find((r) => r.platform === 'telegram' && r.username !== undefined && lower(r.username) === lower(channel));
}

/**
 * How a node is named on a small card: the platform, the main line (a Telegram post's number, or the last part of a
 * page's address) and the subtitle (the channel; empty for a page, whose kind the screen says in words).
 */
export function nodeParts(n: DistNode): { platform: Platform; main: string; sub: string } {
  const channel = channelOf(n);
  if (channel && n.url) return { platform: n.platform, main: n.url.split('/').pop()!, sub: channel };
  try {
    const u = new URL(n.url ?? '');
    const last = u.pathname.split('/').filter(Boolean).pop();
    return { platform: n.platform, main: last ?? u.hostname.replace(/^www\./, ''), sub: '' };
  } catch {
    return { platform: n.platform, main: n.label, sub: '' };
  }
}

/** When a node was observed: the platform's own post time when known, else when the survivor first saw it. */
export function observedAt(n: DistNode): string {
  return n.postedAt ?? n.firstSeenAt;
}

/** Oldest observed first; ties by id, so the order never depends on how the store returned them. */
export function byObserved(a: DistNode, b: DistNode): number {
  return observedAt(a).localeCompare(observedAt(b)) || a.id.localeCompare(b.id);
}

/** The earliest **observed** node (the "Earliest observed" chip). Never called the origin or the creator: hidden posts exist. */
export function earliest(nodes: DistNode[]): DistNode | undefined {
  return [...nodes].sort(byObserved)[0];
}

/**
 * Line style and colour of each edge label, shared by the map and its legend (never colour alone: words too). The
 * colours are for the map's Observatory navy (Quiet Dawn "Constellation"): each is at least 3:1 on it.
 */
export const EDGE_STYLE: Record<EdgeLabel, { stroke: string; dash?: string }> = {
  observed_forward: { stroke: 'var(--periwinkle)' }, // solid: the platform itself shows the forward
  matching_copy: { stroke: 'var(--coral)', dash: '7 5' }, // dashed: fingerprints are close
  survivor_reported: { stroke: 'var(--silver)', dash: '2 5' }, // dotted: added by the person
  edited_copy: { stroke: 'var(--coral-light)', dash: '10 4 2 4' }, // dash-dot: the AI embedding is close (CP-14)
};

/** One edge. The id is derived from its ends and label, so writing it twice never makes two edges. */
export function edge(caseId: string, from: string, to: string, label: EdgeLabel, hammingBits?: number): DistEdge {
  return { id: `${caseId}-e-${label}-${from}-${to}`, caseId, from, to, label, ...(hammingBits === undefined ? {} : { hamming: hammingBits }) };
}

/**
 * Observed forward edges for a node joining the map: from the earliest post of the channel it says it was forwarded
 * from, and to every node already on the map that says it was forwarded from this node's channel.
 * `forwardedFrom` maps node id → the channel that node names (the platform's own attribution).
 */
export function forwardEdges(caseId: string, nodes: DistNode[], node: DistNode, forwardedFrom: Record<string, string>): DistEdge[] {
  const others = nodes.filter((n) => n.id !== node.id);
  const out: DistEdge[] = [];
  const source = forwardedFrom[node.id];
  if (source) {
    const from = earliest(others.filter((n) => channelOf(n) === lower(source)));
    if (from) out.push(edge(caseId, from.id, node.id, 'observed_forward'));
  }
  const mine = channelOf(node);
  if (mine) {
    for (const n of others) if (forwardedFrom[n.id] && lower(forwardedFrom[n.id]) === mine) out.push(edge(caseId, node.id, n.id, 'observed_forward'));
  }
  return out;
}

/**
 * The Matching copy edge for a node found by its pHash: from the earliest-observed node within HAMMING_LIKELY of it
 * (spec 5.3), with the distance. None when no node with a known pHash is that close.
 */
export function matchingEdge(caseId: string, nodes: DistNode[], node: DistNode, phashOf: (n: DistNode) => Hex | undefined): DistEdge | undefined {
  const mine = phashOf(node);
  if (!mine) return undefined;
  const close = nodes.flatMap((n) => {
    const h = n.id === node.id ? undefined : phashOf(n);
    const d = h === undefined ? Infinity : hamming(h, mine);
    return d <= HAMMING_LIKELY ? [{ n, d }] : [];
  });
  const from = [...close].sort((a, b) => byObserved(a.n, b.n))[0];
  return from ? edge(caseId, from.n.id, node.id, 'matching_copy', from.d) : undefined;
}

/** Related posts that are not on the map yet (spec 5.3: the client drops results already present as nodes). */
export function notOnMap(caseId: string, posts: TgPost[], nodes: DistNode[]): TgPost[] {
  const have = new Set(nodes.map((n) => n.id));
  return posts.filter((p) => !have.has(postNodeId(caseId, p.channel, p.post)));
}

/**
 * The map in rows for drawing: a node sits one row below the deepest node that points at it, so every edge points
 * down; inside a row, oldest observed first. A cycle (never expected) cannot loop: a node is placed once.
 */
export function layers(nodes: DistNode[], edges: DistEdge[]): DistNode[][] {
  const sorted = [...nodes].sort(byObserved);
  const depth = new Map<string, number>();
  const parents = (id: string) => edges.filter((e) => e.to === id && e.from !== id).map((e) => e.from);
  const depthOf = (id: string, seen: Set<string>): number => {
    if (depth.has(id)) return depth.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const ps = parents(id).filter((p) => nodes.some((n) => n.id === p));
    const d = ps.length ? Math.max(...ps.map((p) => depthOf(p, seen) + 1)) : 0;
    depth.set(id, d);
    return d;
  };
  const rows: DistNode[][] = [];
  for (const n of sorted) (rows[depthOf(n.id, new Set())] ??= []).push(n);
  return rows.filter(Boolean);
}
