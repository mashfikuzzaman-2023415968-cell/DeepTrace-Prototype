/**
 * The PIN session (spec 4.2, FR-1.4, FR-1.5, proposal 8.2). The AES key exists only in this module's memory:
 * locking, QuickExit, 2 minutes idle or a page reload drop it, and then nothing can be decrypted.
 * A wrong PIN shows nothing: `unlock` just returns false.
 */
import { deriveKey, newSalt, openJson, sealJson } from '../crypto';
import { db } from './db';

/** Thrown by every caseStore call while the session is locked. */
export class LockedError extends Error {
  constructor() { super('locked'); this.name = 'LockedError'; }
}

const CHECK_TOKEN = 'notes-ok';  // a known value; decrypting it proves the PIN without storing the PIN
const MAX_MISSES = 5;
const WAIT_MS = 30_000;          // after 5 wrong PINs, every try fails for 30 s (client side, spec 4.2)
const ACTIVITY = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const;

let key: CryptoKey | null = null;
let misses = 0;
let waitUntil = 0;
let idle: ReturnType<typeof setTimeout> | undefined;
let stopIdle: (() => void) | undefined;

/** The key for `caseStore`; throws `LockedError` while locked. Not part of the public session API. */
export function currentKey(): CryptoKey {
  if (!key) throw new LockedError();
  return key;
}

/** The PIN session of spec 4.2. */
export const session = {
  /** True once a PIN has been set on this device. */
  async hasPin(): Promise<boolean> {
    return (await db.kv.get('check')) !== undefined;
  },

  /** Sets the first PIN (4 to 8 digits) and unlocks. Refuses if one exists: changing it would mean re-encrypting everything. */
  async setPin(pin: string): Promise<void> {
    if (!/^\d{4,8}$/.test(pin)) throw new Error('PIN must be 4 to 8 digits');
    if (await this.hasPin()) throw new Error('a PIN is already set');
    const salt = newSalt();
    const k = await deriveKey(pin, salt);
    const check = await sealJson(k, CHECK_TOKEN);
    await db.kv.bulkPut([
      { id: 'salt', caseId: '', iv: salt },
      { id: 'check', caseId: '', iv: check.iv, ct: check.ct },
    ]);
    key = k;
    this.startIdleTimer(); // every way in starts the 2-minute lock (FR-1.5), the demo loader too
  },

  /** Unlocks with the PIN. Wrong PIN, no PIN, or within the 30 s wait: false, and nothing is revealed. */
  async unlock(pin: string): Promise<boolean> {
    if (Date.now() < waitUntil) return false;
    const [salt, check] = await Promise.all([db.kv.get('salt'), db.kv.get('check')]);
    if (!salt || !check?.ct) return false;
    const k = await deriveKey(pin, salt.iv);
    try {
      if ((await openJson<string>(k, check.iv, check.ct)) !== CHECK_TOKEN) throw new Error('bad check');
    } catch {
      misses += 1;
      if (misses >= MAX_MISSES) { misses = 0; waitUntil = Date.now() + WAIT_MS; }
      return false;
    }
    misses = 0;
    key = k;
    this.startIdleTimer();
    return true;
  },

  /** Drops the key. Data stays on the device, encrypted. */
  lock(): void {
    key = null;
    stopIdle?.(); // a locked vault needs no activity listeners
    stopIdle = undefined;
  },

  /** True while the key is in memory. */
  isUnlocked(): boolean {
    return key !== null;
  },

  /** Locks after `ms` without a tap, key press, touch or scroll (FR-1.5). Calling it again restarts it. */
  startIdleTimer(ms = 120_000): void {
    stopIdle?.();
    const reset = () => { clearTimeout(idle); idle = setTimeout(() => session.lock(), ms); };
    ACTIVITY.forEach((e) => addEventListener(e, reset, { passive: true }));
    stopIdle = () => { clearTimeout(idle); ACTIVITY.forEach((e) => removeEventListener(e, reset)); };
    reset();
  },
};
