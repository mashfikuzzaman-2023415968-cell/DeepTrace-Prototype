/**
 * The only way the app talks to the server (spec 4.5, NFR-1, PCA s.4): JSON only, 64 KB at most, 8 s timeout.
 * It is the phone-side twin of the server's guard. A binary or oversized body is a programming error, so it
 * throws before anything is sent. A network problem is normal life on a phone, so it returns `{ok: false}` and
 * never throws into the UI.
 */

/** Largest body ever sent, in bytes; the server refuses more with 413 (spec 4.5). */
export const MAX_BODY = 65_536;
/** Give up after 8 s, so a weak connection never leaves the survivor waiting on a spinner. */
export const TIMEOUT_MS = 8_000;

/** What every call returns: data on success, a reason otherwise. */
export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status?: number; error: 'network' | 'timeout' | 'http'; data?: unknown };

/** True for anything that carries raw bytes: Blob or File, ArrayBuffer, typed arrays and views, FormData. */
function isBinary(v: unknown): boolean {
  return (typeof Blob !== 'undefined' && v instanceof Blob)
    || v instanceof ArrayBuffer || ArrayBuffer.isView(v)
    || (typeof FormData !== 'undefined' && v instanceof FormData);
}

/** Throws if raw bytes hide anywhere in the body, at any depth (JSON.stringify would silently turn a Blob into {}). */
function assertNoBinary(v: unknown, seen = new Set<unknown>()): void {
  if (isBinary(v)) throw new Error('api: binary bodies are never sent (no image may leave the device)');
  if (v && typeof v === 'object' && !seen.has(v)) {
    seen.add(v);
    Object.values(v).forEach((x) => assertNoBinary(x, seen));
  }
}

/** The JSON text of a body, after every check; throws instead of ever sending something unsafe. */
function encodeBody(body: unknown): string {
  assertNoBinary(body);
  const json = JSON.stringify(body);
  if (/data:image\//i.test(json)) throw new Error('api: an image encoded as text is still an image; not sent');
  if (new TextEncoder().encode(json).byteLength > MAX_BODY) throw new Error('api: body over 64 KB; not sent');
  return json;
}

async function request<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown, headers: Record<string, string> = {}): Promise<ApiResult<T>> {
  const init: RequestInit = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.body = encodeBody(body); // may throw: a bug in the caller, never a network state
    init.headers = { ...headers, 'content-type': 'application/json' };
  }
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  init.signal = abort.signal;
  try {
    const res = await fetch(`/api${path}`, init);
    const text = await res.text();
    let data: unknown;
    try { data = text ? JSON.parse(text) : undefined; } catch {
      return { ok: false, status: res.status, error: 'http' }; // not JSON (e.g. an HTML error page): not our API
    }
    return res.ok ? { ok: true, status: res.status, data: data as T } : { ok: false, status: res.status, error: 'http', data };
  } catch {
    return { ok: false, error: abort.signal.aborted ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
  }
}

/** JSON client for `/api` (same origin; the dev server proxies it to :8000). */
export const api = {
  /** GET /api{path}; optional extra headers (the partner key, CP-13). */
  get: <T>(path: string, headers?: Record<string, string>) => request<T>('GET', path, undefined, headers),
  /** POST /api{path} with a JSON body; optional extra headers. */
  post: <T>(path: string, body: unknown, headers?: Record<string, string>) => request<T>('POST', path, body, headers),
  /** DELETE /api{path}, no body. */
  del: <T = undefined>(path: string) => request<T>('DELETE', path),
};

/** The consent header value the server requires for the one image endpoint (CP-14). */
export const AI_CONSENT = 'analyse-in-memory';
/** The image endpoint's own limits (CP-14): 5,000,000 bytes, and a slower answer allowed (the model runs on a CPU). */
export const AI_MAX_BYTES = 5_000_000;
const AI_TIMEOUT_MS = 30_000;
const AI_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * CP-14: the ONLY call that sends picture bytes, and only to `POST /api/analysis/image`, which analyses them in memory
 * and keeps nothing. The caller must have the person's explicit, unticked-by-default consent for this one picture.
 * Never used anywhere else; the JSON client above still refuses every binary body.
 */
export async function analyseImage<T>(file: Blob): Promise<ApiResult<T>> {
  if (!AI_TYPES.includes(file.type) || file.size > AI_MAX_BYTES) return { ok: false, status: file.size > AI_MAX_BYTES ? 413 : 415, error: 'http' };
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), AI_TIMEOUT_MS);
  try {
    const res = await fetch('/api/analysis/image', {
      method: 'POST', body: file, signal: abort.signal,
      headers: { 'content-type': file.type, 'x-deeptrace-consent': AI_CONSENT },
    });
    const data = await res.json().catch(() => undefined);
    return res.ok ? { ok: true, status: res.status, data: data as T } : { ok: false, status: res.status, error: 'http', data };
  } catch {
    return { ok: false, error: abort.signal.aborted ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
  }
}
