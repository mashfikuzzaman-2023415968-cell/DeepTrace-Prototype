// T-REG1 (one label, authority reference, no notes) and T-NOXCASE (no cross-case matching, FR-14.5).
import { beforeEach, describe, expect, it } from 'vitest';
import { caseStore, session } from '@/core/store';
import { validateEntry, type EntryDraft } from './validate';

const ok: EntryDraft = { username: '@fake_profile_21', platform: 'facebook', observedAt: '2026-12-05T19:40:00.000Z',
  incident: 'manipulated_image', label: 'observed', evidenceIds: [], includeIn: [] };

describe('T-REG1 validateEntry', () => {
  it('accepts a complete entry', () => expect(validateEntry(ok)).toEqual([]));

  it('needs exactly one known label, nothing preselected', () => {
    expect(validateEntry({ ...ok, label: undefined })).toContain('label');
    expect(validateEntry({ ...ok, label: 'dangerous' as never })).toContain('label');
    expect(validateEntry({ ...ok, label: ['observed', 'reported'] as never })).toContain('label');
  });

  it('Officially verified needs an authority reference', () => {
    expect(validateEntry({ ...ok, label: 'officially_verified' })).toContain('authority');
    expect(validateEntry({ ...ok, label: 'officially_verified', labelEvidence: 'PCSW letter 12/2026' })).toEqual([]);
  });

  it('refuses free-text notes about the person, bad links, no identity, future times', () => {
    expect(validateEntry({ ...ok, notes: 'lives near the station' })).toContain('extra');
    expect(validateEntry({ ...ok, postUrl: 'javascript:alert(1)' })).toContain('url');
    expect(validateEntry({ ...ok, username: ' ' })).toContain('identity');
    expect(validateEntry({ ...ok, observedAt: '2999-01-01T00:00:00.000Z' })).toContain('time');
  });
});

describe('T-NOXCASE', () => {
  beforeEach(() => caseStore.wipeAll());

  it("an account named in one case is never visible from another case", async () => {
    await session.setPin('2468');
    await caseStore.createCase('bn');
    await caseStore.upsertRegistry(ok);
    expect(await caseStore.listRegistry()).toHaveLength(1);
    await caseStore.createCase('bn'); // a second case on the same phone becomes the active one
    expect(await caseStore.listRegistry()).toEqual([]);
  });
});
