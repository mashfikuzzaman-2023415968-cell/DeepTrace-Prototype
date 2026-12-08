/**
 * Sealing (FR-3.1, FR-3.3, FR-3.5; spec 8.1): read a picked file, fingerprint it on the phone, check it, and store
 * it through `caseStore` with its custody entries. Only `requestReceipt` talks to the server, and it sends only the
 * fingerprint.
 */
import type { ApiResult } from '@/core/api';
import { api } from '@/core/api';
import type { EvidenceContext, EvidenceItem, HashReceipt, Hex, Platform } from '@/core/contracts';
import { sha256Hex } from '@/core/crypto';
import { phash } from '@/core/hash';
import { caseStore } from '@/core/store';
import { checkImage, type Nsfw } from './classify';
import type { ModelLoader } from './model';

/** The picked file could not be read or decoded. The screen answers: try a screenshot instead. */
export class UnreadableFileError extends Error {
  constructor() {
    super('unreadable file');
    this.name = 'UnreadableFileError';
  }
}

/** The server did not answer a usable receipt. Nothing was attached; the evidence is unchanged. */
export class ReceiptError extends Error {
  constructor() {
    super('no receipt');
    this.name = 'ReceiptError';
  }
}

/** A picked picture, fingerprinted and checked, ready to seal. */
export interface Prepared {
  blob: Blob;
  bytes: number;
  sha256: Hex;
  phash: Hex;
  width: number;
  height: number;
  nsfw: Nsfw;
}

/** The steps of `prepare`, each replaceable so the tests need no canvas, no model and no real crypto. */
export interface PrepareDeps {
  readBytes(blob: Blob): Promise<ArrayBuffer>;
  decode(blob: Blob): Promise<ImageBitmap>;
  sha256Hex(bytes: ArrayBuffer): Promise<Hex>;
  phash(img: CanvasImageSource): Hex;
  check(img: CanvasImageSource): Promise<Nsfw>;
}

/** Blob bytes; FileReader where `Blob.arrayBuffer` is missing (older WebViews, jsdom), as `core/store` does. */
export function readBytes(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as ArrayBuffer);
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(blob);
  });
}

const decode = (blob: Blob): Promise<ImageBitmap> => createImageBitmap(blob);

/**
 * Reads, fingerprints and checks one picture, all on the phone. Throws `UnreadableFileError` for a file that is not
 * a picture; a failure in a later step is left to the caller and seals nothing.
 */
export async function prepare(file: Blob, load: ModelLoader, deps: Partial<PrepareDeps> = {}): Promise<Prepared> {
  const d: PrepareDeps = { readBytes, decode, sha256Hex, phash, check: (img) => checkImage(img, load), ...deps };
  let bytes: ArrayBuffer;
  let bitmap: ImageBitmap;
  try {
    [bytes, bitmap] = await Promise.all([d.readBytes(file), d.decode(file)]);
  } catch {
    throw new UnreadableFileError(); // a corrupt or non-picture file: nothing is sealed, nothing is sent
  }
  try {
    const { width, height } = bitmap;
    const phashValue = d.phash(bitmap);
    const [sha256, nsfw] = await Promise.all([d.sha256Hex(bytes), d.check(bitmap)]); // independent: run together
    return { blob: file, bytes: bytes.byteLength, sha256, phash: phashValue, width, height, nsfw };
  } finally {
    bitmap.close?.(); // a decoded 12 MP photo holds about 48 MB: free it now, not at the next garbage collection
  }
}

/** What the survivor may type about where they saw it. Every field is optional: empty means "not given". */
export interface ContextInput {
  url: string;
  platform: Platform | null;
  account: string;
  /** A date input's value, `YYYY-MM-DD`, or empty. */
  firstSeen: string;
  caption: string;
}

/** True for a public web link. */
export function isLink(s: string): boolean {
  return /^https?:\/\/\S+$/.test(s.trim());
}

/** Turns the form into the stored context: only the fields that were filled, trimmed. */
export function toContext(c: ContextInput): EvidenceContext {
  const out: EvidenceContext = {};
  const url = c.url.trim();
  const account = c.account.trim();
  const caption = c.caption.trim();
  if (url) out.url = url;
  if (c.platform) out.platform = c.platform;
  if (account) out.account = account;
  if (c.firstSeen) {
    const [y, m, day] = c.firstSeen.split('-').map(Number);
    if (y && m && day) out.firstSeenAt = new Date(y, m - 1, day).toISOString(); // that day, local midnight
  }
  if (caption) out.caption = caption;
  return out;
}

/** The custody detail for added context: which fields, never what they say (the values are in the evidence itself). */
const CONTEXT_LABELS: [keyof EvidenceContext, string][] = [
  ['url', 'link'],
  ['platform', 'platform'],
  ['account', 'account'],
  ['firstSeenAt', 'first seen'],
  ['caption', 'caption'],
];
const contextDetail = (c: EvidenceContext): string => CONTEXT_LABELS.filter(([k]) => c[k] !== undefined).map(([, name]) => name).join(', ');

/** Seals a link on its own: a `link` item with its context and no fingerprints. The store appends custody `sealed`. */
export async function sealLink(context: EvidenceContext, source: EvidenceItem['source']): Promise<EvidenceItem> {
  return caseStore.addEvidence({ kind: 'link', source, nsfw: 'not_run', context });
}

/**
 * Seals a checked picture. The picture itself is kept (encrypted, by the store) only when the check said `safe`;
 * otherwise only the fingerprints and the context stay. Appends custody `context_added` when details were given.
 */
export async function sealPicture(p: Prepared, context: EvidenceContext, source: EvidenceItem['source']): Promise<EvidenceItem> {
  // The kind is read, not asked: a threat page seals messages, phones save screenshots as PNG and photos as JPEG.
  const kind = source === 'threat' ? 'message' : p.blob.type === 'image/png' ? 'screenshot' : 'image';
  const item = await caseStore.addEvidence(
    {
      kind, source, sha256: p.sha256, phash: p.phash, mime: p.blob.type || undefined, bytes: p.bytes,
      width: p.width, height: p.height, nsfw: p.nsfw, context,
    },
    p.nsfw === 'safe' ? p.blob : undefined,
  );
  if (Object.keys(context).length > 0) await caseStore.appendCustody({ evidenceId: item.id, action: 'context_added', detail: contextDetail(context) });
  return item;
}

type Post = (path: string, body: unknown) => Promise<ApiResult<HashReceipt>>;
const postJson: Post = (path, body) => api.post<HashReceipt>(path, body);

/** True for an answer that is a receipt for exactly this hash. The server signs; the phone checks the shape. */
function isReceiptFor(x: unknown, sha256: Hex): x is HashReceipt {
  if (!x || typeof x !== 'object') return false;
  const r = x as Record<string, unknown>;
  return r.sha256 === sha256 && typeof r.serverTime === 'string' && Number.isFinite(Date.parse(r.serverTime))
    && typeof r.sig === 'string' && /^[0-9a-f]{64}$/.test(r.sig);
}

/**
 * Asks the server for its time for one fingerprint and attaches the receipt (FR-3.5). Sends `{ sha256 }` and nothing
 * else, only when the survivor taps. An item that already has its receipt for this hash keeps it: no second request
 * and no second custody entry. Throws `ReceiptError` when there is no fingerprint or no usable receipt came back.
 */
export async function requestReceipt(item: Pick<EvidenceItem, 'id' | 'sha256' | 'receipt'>, post: Post = postJson): Promise<HashReceipt> {
  const { id, sha256, receipt } = item;
  if (!sha256) throw new ReceiptError(); // a link item has no fingerprint to time
  if (receipt && receipt.sha256 === sha256) return receipt;
  const r = await post('/receipts', { sha256 });
  if (!r.ok || !isReceiptFor(r.data, sha256)) throw new ReceiptError();
  await caseStore.updateEvidence(id, { receipt: r.data });
  await caseStore.appendCustody({ evidenceId: id, action: 'receipt_attached', detail: 'server time receipt' });
  return r.data;
}
