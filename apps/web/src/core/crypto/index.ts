/**
 * On-device crypto (spec 3.1, 4.2; FR-3.4, NFR-2). Web Crypto only: no library, no server, nothing leaves the phone.
 * A PIN becomes an AES-GCM-256 key with PBKDF2-SHA-256 (210,000 iterations). Every sealed value gets a fresh
 * random 12-byte IV, so the same data never encrypts to the same bytes twice.
 */

/** PBKDF2 rounds (spec 3.1): slows down guessing a PIN from a copied database (OWASP 2023 guidance). */
export const PBKDF2_ITERATIONS = 210_000;
/** Bytes backed by a plain ArrayBuffer, the type Web Crypto accepts (TypeScript 5.9). */
export type Bytes = Uint8Array<ArrayBuffer>;
const enc = new TextEncoder();
const dec = new TextDecoder();

/** Lowercase hex of bytes. */
export function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** SHA-256 as 64 lowercase hex characters. Strings are hashed as UTF-8. */
export async function sha256Hex(data: BufferSource | string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? enc.encode(data) : data));
}

/** 16 random bytes for PBKDF2. Not secret; stored next to the data so the same PIN gives the same key. */
export function newSalt(): Bytes {
  return crypto.getRandomValues(new Uint8Array(16));
}

/** Turns a PIN into the AES-GCM-256 key. Non-extractable: even our own code cannot read the key bytes out. */
export async function deriveKey(pin: string, salt: Bytes): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** A sealed value: the IV and the ciphertext (which includes GCM's 16-byte integrity tag). */
export interface Sealed { iv: Bytes; ct: ArrayBuffer }

/** Encrypts bytes with a fresh IV. */
export async function seal(key: CryptoKey, bytes: BufferSource): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12)); // never reused: a repeated IV would break AES-GCM
  return { iv, ct: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes) };
}

/** Decrypts; throws if the key is wrong or a single bit was changed (the GCM tag fails). */
export async function open(key: CryptoKey, iv: Bytes, ct: ArrayBuffer): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
}

/** Encrypts any JSON value. */
export function sealJson(key: CryptoKey, value: unknown): Promise<Sealed> {
  return seal(key, enc.encode(JSON.stringify(value)));
}

/** Decrypts a value sealed with `sealJson`. */
export async function openJson<T>(key: CryptoKey, iv: Bytes, ct: ArrayBuffer): Promise<T> {
  return JSON.parse(dec.decode(await open(key, iv, ct))) as T;
}
