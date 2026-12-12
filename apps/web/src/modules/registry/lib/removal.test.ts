import { describe, expect, it } from 'vitest';
import type { EvidenceItem, RegistryEntry } from '@/core/contracts';
import { due, fingerprintFor, markRemoved, verdict } from './removal';

const entry = (state?: string, postUrl = 'https://t.me/chan_x/5') => ({
  id: 'r1', caseId: 'c', platform: 'telegram', observedAt: '2026-12-01T00:00:00Z', incident: 'distribution', label: 'observed',
  evidenceIds: ['e2'], includeIn: [], postUrl,
  ...(state ? { reportStatus: { platform: 'telegram', state, updatedAt: '2026-12-02T00:00:00Z', simulated: false } } : {}),
}) as RegistryEntry;

describe('T-REMOVED: checking that a reported post was taken down', () => {
  it('checks only reported post links that are not yet removed', () => {
    expect(due(entry('submitted'))).toBe(true);
    expect(due(entry('no_response'))).toBe(true);
    expect(due(entry('removed'))).toBe(false);
    expect(due(entry())).toBe(false); // never reported
    expect(due(entry('submitted', ''))).toBe(false); // no link to open
  });

  it('marks removed only when the page is gone; a missing picture waits for the person; errors are never guessed', () => {
    expect(verdict('gone', true)).toBe('gone');
    expect(verdict('likely_same', true)).toBe('still_up');
    expect(verdict('no_match', true)).toBe('picture_gone');
    expect(verdict('no_match', false)).toBe('still_up'); // checked without a fingerprint: the page is simply up
    for (const s of ['login_required', 'unreachable', 'refused']) expect(verdict(s, true)).toBe('cannot_check');
  });

  it("uses the entry's own sealed picture first and records the removal date", () => {
    const ev = [{ id: 'e1', phash: 'aaaaaaaaaaaaaaaa' }, { id: 'e2', phash: 'bbbbbbbbbbbbbbbb' }] as EvidenceItem[];
    expect(fingerprintFor(entry('submitted'), ev)).toBe('bbbbbbbbbbbbbbbb');
    const m = markRemoved(entry('submitted'), new Date('2026-12-13T09:00:00Z'));
    expect(m.reportStatus).toMatchObject({ state: 'removed', updatedAt: '2026-12-13T09:00:00.000Z', platform: 'telegram' });
  });
});
