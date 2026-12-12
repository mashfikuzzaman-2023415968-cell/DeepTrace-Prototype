// T-REDACT (spec 9.1, CP-14 step 7): suggestions find Bangladeshi phone numbers (ASCII and Bangla digits), emails,
// address cues and profile links in the person's own words; links get only phone and email; hiding replaces every
// occurrence and only counts remain; the pack and the hand-over summary carry the hidden values nowhere.
import { beforeEach, describe, expect, it } from 'vitest';
import { buildPackModel } from '../../modules/pack/lib/model';
import { buildPackSummary, caseStore, HIDDEN, redactionCounts, redactText, session, suggestRedactions } from './index';

describe('T-REDACT: suggestions', () => {
  it('finds each kind in free text', () => {
    const s = suggestRedactions([
      'Call me on 01712-345678 or +880 1812 345678, or ০১৯১২৩৪৫৬৭৮. Mail mitu.demo@example.org.',
      'I live at House 12, Road 5/A. বাসা নং ১২, রোড ৫। My profile https://facebook.com/mitu.demo is public.',
    ]);
    const by = (k: string) => s.filter((x) => x.kind === k).map((x) => x.value);
    expect(by('phone')).toEqual(['01712-345678', '+880 1812 345678', '০১৯১২৩৪৫৬৭৮']);
    expect(by('email')).toEqual(['mitu.demo@example.org']);
    expect(by('address')).toEqual(['House 12', 'Road 5/A', 'বাসা নং ১২', 'রোড ৫']);
    expect(by('own_profile')).toEqual(['https://facebook.com/mitu.demo']);
  });

  it('ignores longer numbers, post links and hashes; links get phones and emails only', () => {
    expect(suggestRedactions(['ref 9901712345678123 and https://facebook.com/fake.page.demo/posts/101 and ' + 'a'.repeat(64)])).toEqual([]);
    expect(suggestRedactions([], ['https://facebook.com/someone', 'House 9', 'x@y.org'])).toEqual([{ kind: 'email', value: 'x@y.org' }]);
  });

  it('suggests each value once, and nothing is hidden until chosen', () => {
    const s = suggestRedactions(['01712345678', '01712345678 again']);
    expect(s).toHaveLength(1);
    expect(redactText('01712345678 again', [])).toBe('01712345678 again');
  });

  it('hides every occurrence and keeps only counts', () => {
    const hide = [{ kind: 'phone' as const, value: '01712345678' }, { kind: 'email' as const, value: 'a@b.org' }];
    expect(redactText('01712345678, a@b.org, 01712345678', hide)).toBe(`${HIDDEN}, ${HIDDEN}, ${HIDDEN}`);
    expect(redactText(undefined, hide)).toBeUndefined();
    expect(redactionCounts(hide)).toEqual([{ kind: 'phone', count: 1 }, { kind: 'email', count: 1 }]);
  });
});

describe('T-REDACT: the pack and the hand-over use the redacted values', () => {
  beforeEach(async () => {
    await caseStore.wipeAll();
    await session.setPin('2468');
    await caseStore.createCase('bn');
  });

  it('removes hidden values from every field and records counts', async () => {
    const e = await caseStore.addEvidence({ kind: 'link', source: 'survivor', nsfw: 'not_run',
      context: { url: 'https://facebook.com/fake.page.demo/posts/101', caption: 'call 01712345678', note: 'my mail a@b.org' } });
    const redactions = [{ kind: 'phone' as const, value: '01712345678' }, { kind: 'email' as const, value: 'a@b.org' }];
    const m = await buildPackModel({ variant: 'pcsw', evidenceIds: [e.id], registryIds: [], includeSignals: false, includeStory: false, redactions });
    const s = await buildPackSummary({ variant: 'pcsw', evidenceIds: [e.id], registryIds: [], includeSignals: false, redactions });
    for (const out of [JSON.stringify(m), JSON.stringify(s)]) {
      expect(out).not.toMatch(/01712345678|a@b\.org/);
      expect(out).toContain('fake.page.demo/posts/101'); // the evidence itself stays
    }
    expect(m.redactions).toEqual(redactionCounts(redactions));
    expect(s.redactions).toEqual(redactionCounts(redactions));
  });

  it('adds no redactions field when nothing was hidden, and counts picture previews as hidden', async () => {
    const e = await caseStore.addEvidence({ kind: 'screenshot', source: 'survivor', nsfw: 'safe', sha256: 'c'.repeat(64), context: {} },
      new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }));
    const s = await buildPackSummary({ variant: 'pcsw', evidenceIds: [e.id], registryIds: [], includeSignals: false });
    expect('redactions' in s).toBe(false);
    const m = await buildPackModel({ variant: 'pcsw', evidenceIds: [e.id], registryIds: [], includeSignals: false, includeStory: false });
    expect(m.redactions).toEqual([{ kind: 'image_preview', count: 1 }]);
  });

  it('notes go in only when ticked; the source graph only when asked, numbered by time, with the earliest marked', async () => {
    const e = await caseStore.addEvidence({ kind: 'link', source: 'survivor', nsfw: 'not_run',
      context: { url: 'https://t.me/demo_dhaka_gossip/412', note: 'seen in the class group, call 01712345678' } });
    const c = (await caseStore.getActiveCase())!;
    const node = (id: string, url: string, at: string, label: string) => ({ id, caseId: c.id, kind: 'post' as const, platform: 'telegram' as const,
      label, url, postedAt: at, firstSeenAt: at, simulated: true });
    await caseStore.upsertNodes(
      [node('b', 'https://t.me/demo_campus_talk/77', '2026-11-03T10:00:00.000Z', 'demo_campus_talk/77'),
       node('a', 'https://t.me/demo_dhaka_gossip/412', '2026-11-02T18:20:00.000Z', 'demo_dhaka_gossip/412')]);
    await caseStore.upsertEdges([{ id: 'e1', caseId: c.id, from: 'a', to: 'b', label: 'edited_copy' }]);
    const base = { variant: 'pcsw' as const, evidenceIds: [e.id], registryIds: [], includeSignals: false, includeStory: false };

    const off = await buildPackModel(base);
    expect(off.evidence[0].note).toBeUndefined();
    expect(off.graph).toBeUndefined();

    const hide = [{ kind: 'phone' as const, value: '01712345678' }];
    const on = await buildPackModel({ ...base, includeNotes: true, includeGraph: true, redactions: hide });
    expect(on.evidence[0].note).toBe(`seen in the class group, call ${HIDDEN}`);
    expect(on.graph?.posts.map((p) => [p.n, p.label, p.earliest])).toEqual([[1, 'demo_dhaka_gossip/412', true], [2, 'demo_campus_talk/77', false]]);
    expect(on.graph?.links).toEqual([{ source: 1, target: 2, label: 'edited_copy' }]);
    expect(JSON.stringify(on.graph)).not.toMatch(/"(a|b|e1)"|caseId/); // no internal ids leave

    const s = await buildPackSummary({ ...base, includeGraph: true });
    expect(s.graph).toMatchObject({ nodes: 2, edges: 1, earliestObservedUrl: 'https://t.me/demo_dhaka_gossip/412' });
    expect('graph' in (await buildPackSummary(base))).toBe(false);
  });
});
