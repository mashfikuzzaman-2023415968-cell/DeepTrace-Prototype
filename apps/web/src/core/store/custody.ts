/**
 * The chain-of-custody hash chain (FR-3.6, contracts.ts CustodyEntry, Appendix E). Each entry's hash covers the
 * previous entry's hash, so changing, removing or reordering any entry breaks the chain from that point. It
 * supports, never replaces, the Evidence Act s.65B(4) certificate and the s.85B presumption.
 */
import type { CustodyEntry, Hex } from '../contracts';
import { sha256Hex } from '../crypto';

/** The `prevHash` of the first entry: 64 zeros. */
export const ZERO_HASH: Hex = '0'.repeat(64);

/** entryHash = sha256hex(prevHash + '|' + [id, caseId, evidenceId ?? '', at, action, detail].join('|')). */
export function entryHash(prevHash: Hex, e: Omit<CustodyEntry, 'prevHash' | 'entryHash'>): Promise<Hex> {
  return sha256Hex(`${prevHash}|${[e.id, e.caseId, e.evidenceId ?? '', e.at, e.action, e.detail].join('|')}`);
}

/** Checks a chain in order; `brokenAt` is the id of the first entry that does not match. */
export async function verifyChain(entries: CustodyEntry[]): Promise<{ ok: boolean; brokenAt?: string }> {
  let prev = ZERO_HASH;
  for (const e of entries) {
    if (e.prevHash !== prev || (await entryHash(prev, e)) !== e.entryHash) return { ok: false, brokenAt: e.id };
    prev = e.entryHash;
  }
  return { ok: true };
}
