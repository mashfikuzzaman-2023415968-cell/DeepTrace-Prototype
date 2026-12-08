// buildPackSummary (spec 4.2, contracts.ts PackSummary): what a partner may ever receive. The privacy rules are the
// point: no blob, no blobId, no ids, and nothing from outside the chosen items. Runs on the S1 seed through the real
// encrypted store (fake-indexeddb), like the seed's own tests.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SignalResult } from '../contracts';
import { loadScenario } from '../demo/seed';
import { buildPackSummary, caseStore, LockedError, session } from './index';

const S1_PAGE_POST = 'https://facebook.com/fake.page.demo/posts/101';

/** Serves the bundled S1 picture from disk, as the dev server would (Vitest runs in apps/web; urls are /src/...). */
function stubPictureFetch() {
  vi.stubGlobal('fetch', async (url: string) => {
    const file = join(process.cwd(), 'src/core/demo/img', url.split('/').pop() ?? '');
    return new Response(readFileSync(file), { headers: { 'content-type': 'image/png' } });
  });
}

/** The S1 seed: 4 evidence items (a link, the sealed picture, two copies) and one registry entry marked for the PCSW pack. */
async function s1() {
  await loadScenario('s1-fake-page');
  const evidence = await caseStore.listEvidence();
  const registry = await caseStore.listRegistry();
  return { evidence, registry, link: evidence.find((e) => e.kind === 'link')!, shot: evidence.find((e) => e.sha256)! };
}

beforeEach(stubPictureFetch);
afterEach(() => vi.unstubAllGlobals());

describe('buildPackSummary (spec 4.2)', () => {
  it('S1 seed: the case code, the situations, the chosen fingerprints and the registry entry marked for the pack', async () => {
    const { link, shot, registry } = await s1();
    // the legal module rebuilds the plan in the background on triage:updated; wait for it, then the summary must copy its rules
    const plan = await vi.waitFor(async () => (await caseStore.getPlan()) ?? Promise.reject(new Error('no plan yet')));
    const summary = await buildPackSummary({ variant: 'pcsw', evidenceIds: [link.id, shot.id], registryIds: [registry[0].id], includeSignals: false });
    expect(summary.caseCode).toMatch(/^NT-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/);
    expect(summary.situations).toEqual(['fake_image', 'image_online']);
    expect(summary.firedRules).toEqual(plan.firedRules);
    expect(summary.evidence).toHaveLength(2);
    const context = { url: S1_PAGE_POST, platform: 'facebook', account: '@fake_profile_21', firstSeenAt: '2026-12-05T19:40:00.000Z' };
    expect(summary.evidence[0]).toEqual({ sealedAt: link.sealedAt, context }); // the link item has no fingerprint
    expect(summary.evidence[1]).toMatchObject({ sha256: shot.sha256, sealedAt: shot.sealedAt, context });
    expect(summary.evidence[1].phash).toBe(shot.phash); // the demo hash, once the lock file is merged
    expect(summary.registry).toEqual([{ label: 'observed', platform: 'facebook', username: '@fake_profile_21', postUrl: S1_PAGE_POST }]);
    expect(summary.signalsIncluded).toBe(false);
  });

  it('carries no blobId and no data: string, although the sealed picture has a blob', async () => {
    const { evidence, registry, shot } = await s1();
    expect(shot.blobId).toBeTruthy(); // so the checks below are not vacuous
    expect(await caseStore.getBlob(shot.id)).toBeInstanceOf(Blob);
    const summary = await buildPackSummary({ variant: 'pcsw', evidenceIds: evidence.map((e) => e.id), registryIds: registry.map((r) => r.id), includeSignals: true });
    const json = JSON.stringify(summary);
    expect(json).not.toContain('blobId');
    expect(json).not.toContain('data:');

    // Allow-lists: only these keys exist, so ids, mime, bytes, receipt and signals can never ride along.
    expect(Object.keys(summary).sort()).toEqual(['caseCode', 'evidence', 'firedRules', 'registry', 'signalsIncluded', 'situations']);
    for (const e of summary.evidence) {
      expect(Object.keys(e).every((k) => ['sha256', 'phash', 'sealedAt', 'context'].includes(k)), 'evidence keys').toBe(true);
      expect(Object.keys(e.context).every((k) => ['url', 'platform', 'account', 'firstSeenAt', 'caption', 'note'].includes(k)), 'context keys').toBe(true);
    }
    for (const r of summary.registry) expect(Object.keys(r).every((k) => ['label', 'platform', 'username', 'postUrl'].includes(k)), 'registry keys').toBe(true);
    expect(JSON.stringify(summary.evidence)).not.toContain(shot.id);
  });

  it('follows the caller order, drops repeated and unknown ids, and leaks nothing from another case', async () => {
    const { link, shot, registry } = await s1();
    const ordered = await buildPackSummary({ variant: 'pcsw', evidenceIds: [shot.id, link.id, shot.id, 'not-an-id'], registryIds: [], includeSignals: false });
    expect(ordered.evidence.map((e) => e.sha256)).toEqual([shot.sha256, undefined]);

    await caseStore.createCase('bn'); // a new case becomes active: the old case's ids now resolve to nothing
    const other = await buildPackSummary({ variant: 'pcsw', evidenceIds: [link.id, shot.id], registryIds: registry.map((r) => r.id), includeSignals: false });
    expect(other.evidence).toEqual([]);
    expect(other.registry).toEqual([]);
    expect(other.situations).toEqual([]);
  });

  it('a registry entry goes only into the packs the survivor marked it for (FR-14.4)', async () => {
    const { registry } = await s1(); // the S1 entry is marked for the PCSW pack only
    const registryIds = registry.map((r) => r.id);
    const pcsw = await buildPackSummary({ variant: 'pcsw', evidenceIds: [], registryIds, includeSignals: false });
    const lawyer = await buildPackSummary({ variant: 'lawyer', evidenceIds: [], registryIds, includeSignals: false });
    expect(pcsw.registry).toHaveLength(1);
    expect(lawyer.registry).toEqual([]);
  });

  it('signals are included only when asked for and when a chosen item carries a signal marked for the pack (FR-4.4)', async () => {
    const { shot } = await s1();
    const evidenceIds = [shot.id];
    const signal = (includeInPack: boolean): SignalResult => ({ state: 'no_indicators', band: 'low', reasons: [], ranAt: '2026-12-08T01:00:00.000Z', includeInPack });
    const signalsIncluded = () => buildPackSummary({ variant: 'pcsw', evidenceIds, registryIds: [], includeSignals: true });
    await caseStore.updateEvidence(shot.id, { signals: signal(false) });
    expect((await signalsIncluded()).signalsIncluded).toBe(false); // the survivor did not mark it for the pack
    await caseStore.updateEvidence(shot.id, { signals: signal(true) });
    expect((await signalsIncluded()).signalsIncluded).toBe(true);
    const notAsked = await buildPackSummary({ variant: 'pcsw', evidenceIds, registryIds: [], includeSignals: false });
    expect(notAsked.signalsIncluded).toBe(false); // the caller decides per pack
    expect(JSON.stringify(notAsked)).not.toContain('no_indicators'); // the signal result itself never travels in the summary
  });

  it('throws LockedError while locked, and says so when there is no active case', async () => {
    await s1();
    session.lock();
    await expect(buildPackSummary({ variant: 'pcsw', evidenceIds: [], registryIds: [], includeSignals: false })).rejects.toBeInstanceOf(LockedError);
    await caseStore.wipeAll();
    await session.setPin('2468'); // unlocked, but no case was created
    await expect(buildPackSummary({ variant: 'pcsw', evidenceIds: [], registryIds: [], includeSignals: false })).rejects.toThrow(/no active case/);
  });
});
