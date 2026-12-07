// T-CUSTODY (spec 9.1): the chain matches the Appendix E vector and detects a tampered entry.
import { describe, expect, it } from 'vitest';
import type { CustodyEntry } from '../contracts';
import { entryHash, verifyChain, ZERO_HASH } from './custody';

const e1: CustodyEntry = { id: 'c1', caseId: 'case-1', evidenceId: 'ev-1', at: '2026-12-09T10:00:00.000Z', action: 'sealed',
  detail: 'sha256 of file recorded', prevHash: ZERO_HASH, entryHash: 'edd2200cdbff629af5fba036c778aa8f2c8977dddf9340bb896b83553e14c2fd' };
const e2: CustodyEntry = { id: 'c2', caseId: 'case-1', evidenceId: 'ev-1', at: '2026-12-09T10:00:05.000Z', action: 'context_added',
  detail: 'link and platform added', prevHash: e1.entryHash, entryHash: '8a12a6d7c9862383a7d3cf99056dae41e1b9fd6a01c740f36b3e79f6fde50731' };

describe('custody chain', () => {
  it('computes the Appendix E entry hashes', async () => {
    expect(await entryHash(ZERO_HASH, e1)).toBe(e1.entryHash);
    expect(await entryHash(e1.entryHash, e2)).toBe(e2.entryHash);
    expect(await verifyChain([e1, e2])).toEqual({ ok: true });
  });

  it.each(['id', 'caseId', 'evidenceId', 'at', 'action', 'detail'] as const)('changing %s of entry 1 breaks the chain at c1', async (field) => {
    const tampered = { ...e1, [field]: field === 'action' ? 'deleted' : `${e1[field]}x` };
    expect(await verifyChain([tampered, e2])).toEqual({ ok: false, brokenAt: tampered.id });
  });

  it('detects a removed or reordered entry', async () => {
    expect(await verifyChain([e2])).toEqual({ ok: false, brokenAt: 'c2' });
    expect(await verifyChain([e2, e1])).toEqual({ ok: false, brokenAt: 'c2' });
  });
});
