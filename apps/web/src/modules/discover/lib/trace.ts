// Live tracing (CP-15, proposal 6.0 step 4): DeepTrace's server opens each public link once, compares the pictures on
// it with this case's fingerprint IN MEMORY, and reports words, never proof. It follows a Telegram "forwarded from"
// only when the picture was found, at most MAX_LINKS links per run. Fingerprints go out; the picture itself goes out
// only to the optional web search, only after its own unticked consent.
import { api } from '@/core/api';

/** One link's answer from `POST /api/trace/check`. */
export interface TraceResult {
  url: string; finalUrl?: string; platform: string; title?: string; postedAt?: string; forwardedFrom?: string; phashDistance?: number;
  status: 'likely_same' | 'possibly_edited' | 'no_match' | 'no_picture' | 'unreachable' | 'refused'; pictures: number; simulated: false;
  hop: number; // 0 = a link the person gave or chose; n = n forwards back from it
}
/** The fingerprint being traced. */
export interface Fingerprint { phash: string; sha256?: string; embedding?: number[] }

export const MAX_LINKS = 30;
export const MAX_HOPS = 5;
const WEB_CONSENT = 'search-the-web';

export const isMatch = (r: Pick<TraceResult, 'status'>) => r.status === 'likely_same' || r.status === 'possibly_edited';

/** Links typed or pasted, one per line (or separated by spaces): https only, duplicates dropped, at most MAX_LINKS. */
export function parseLinks(text: string): string[] {
  return [...new Set(text.split(/\s+/).map((s) => s.trim()).filter((s) => /^https:\/\/[^\s]+\.[^\s]+/.test(s)))].slice(0, MAX_LINKS);
}

/** Whether this server offers the open-web search (the consent is shown only then). */
export async function webOffered(): Promise<boolean> {
  const r = await api.get<{ web: boolean }>('/trace/info');
  return r.ok && r.data.web;
}

/** The picture → public pages that show it (only after consent; the server forwards it to the search provider). */
export async function searchWeb(picture: Blob): Promise<string[] | null> {
  try {
    const res = await fetch('/api/trace/web', { method: 'POST', body: picture, headers: { 'content-type': picture.type || 'image/jpeg', 'x-deeptrace-consent': WEB_CONSENT } });
    if (!res.ok) return null;
    const data = (await res.json()) as { available: boolean; hits: { url: string }[] };
    return data.available ? data.hits.map((h) => h.url) : null;
  } catch {
    return null;
  }
}

/**
 * Checks each link in order; when the picture is found on a Telegram post that says "forwarded from", that source is
 * checked next (up to MAX_HOPS back). `onResult` is called as each answer arrives, so the screen fills in live.
 */
export async function trace(seeds: string[], fp: Fingerprint, onResult: (r: TraceResult) => void): Promise<TraceResult[]> {
  const queue = seeds.map((url) => ({ url, hop: 0 }));
  const seen = new Set(seeds);
  const out: TraceResult[] = [];
  while (queue.length && out.length < MAX_LINKS) {
    const { url, hop } = queue.shift()!;
    const r = await api.post<Omit<TraceResult, 'hop'>>('/trace/check', {
      url, phash: fp.phash, ...(fp.sha256 ? { sha256: fp.sha256 } : {}), ...(fp.embedding?.length === 768 ? { embedding: fp.embedding } : {}),
    });
    const res: TraceResult = r.ok ? { ...r.data, hop } : { url, platform: 'website', status: 'unreachable', pictures: 0, simulated: false, hop };
    out.push(res);
    onResult(res);
    const src = res.forwardedFrom;
    if (src && isMatch(res) && hop < MAX_HOPS && !seen.has(src)) {
      seen.add(src);
      queue.unshift({ url: src, hop: hop + 1 }); // follow the trail before the next pasted link
    }
  }
  return out;
}
