// Find copies (CP-14, spec 8.6 step 3, proposal 6.0 steps 1 and 3): the phone sends fingerprints only and the server
// searches only its small, authorised, fictional collection. A pasted link is looked up there (live tracing: trace.ts).
import { api } from '@/core/api';
import type { CollectionPost, DiscoverMatch, EvidenceItem } from '@/core/contracts';
import { caseStore } from '@/core/store';

/** What was searched: always a fictional, simulated collection. */
export interface CollectionInfo { name: string; size: number; simulated: true }
/** `POST /api/discover/search` response. */
export interface SearchResult { matches: DiscoverMatch[]; collection: CollectionInfo }
/** `POST /api/discover/by-url` response: the post and its fingerprints. */
export interface UrlResult { post: CollectionPost; phash: string; sha256: string; embedding?: number[] }

/** Searches the collection for one sealed picture (or a looked-up post). Fingerprints only, never pixels. */
export async function search(fp: { phash: string; sha256?: string; embedding?: number[] }): Promise<SearchResult | null> {
  const r = await api.post<SearchResult>('/discover/search', {
    phash: fp.phash, ...(fp.sha256 ? { sha256: fp.sha256 } : {}), ...(fp.embedding?.length === 768 ? { embedding: fp.embedding } : {}),
  });
  return r.ok ? r.data : null;
}

/** The answer to a pasted link. */
export type Lookup = { ok: true; result: UrlResult } | { ok: false; reason: 'shape' | 'notFound' | 'offline' };

/** True for an https link of at most 300 characters (what the server accepts). */
export function isHttps(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' && u.hostname.includes('.') && url.trim().length <= 300;
  } catch {
    return false;
  }
}

/** Looks a pasted link up in the authorised collection (no fetch here; live tracing is lib/trace.ts). */
export async function lookUp(url: string): Promise<Lookup> {
  if (!isHttps(url)) return { ok: false, reason: 'shape' };
  const r = await api.post<UrlResult>('/discover/by-url', { url: url.trim() });
  if (r.ok) return { ok: true, result: r.data };
  return { ok: false, reason: r.status === 404 ? 'notFound' : r.status === 422 ? 'shape' : 'offline' };
}

/** Sealed pictures that can be searched for: they have a pHash (links and messages do not, unless looked up here). */
export const searchable = (items: EvidenceItem[]) => items.filter((e) => !!e.phash);

/**
 * "Save this link to my case" (step 1, a case from a suspicious URL): a link-only evidence item, no pixels, carrying the
 * post's public context and its fingerprint so the copies can be searched again later. Custody `sealed`.
 */
export async function saveLink(r: UrlResult): Promise<EvidenceItem> {
  const existing = (await caseStore.listEvidence()).find((e) => e.kind === 'link' && e.context.url === r.post.url);
  if (existing) return existing;
  return caseStore.addEvidence({
    kind: 'link', source: 'link_intake', nsfw: 'not_run', phash: r.phash,
    ...(r.embedding?.length === 768 ? { embedding: r.embedding } : {}),
    context: { url: r.post.url, platform: r.post.platform, account: r.post.handle, firstSeenAt: r.post.postedAt },
  });
}
