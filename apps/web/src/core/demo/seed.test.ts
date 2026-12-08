// Seed test (spec 9.1, p0-salwa): every scenario loads, S3 creates no case, and the seed writes only through
// caseStore (never Dexie). A recording fake runs tonight; the same checks run on Sara's real store once merged.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScenarioId } from '../contracts';
import { SCENARIOS } from './scenarios';
import seedSource from './seed.ts?raw';
import { loadScenario, type SeedCaseStore, type SeedDeps } from './seed';

const IDS = Object.keys(SCENARIOS) as ScenarioId[];

/** Serves the bundled PNGs from disk, as the dev server would (Vitest runs in apps/web; urls are /src/...). */
function stubPictureFetch() {
  vi.stubGlobal('fetch', async (url: string) => {
    const file = join(process.cwd(), 'src/core/demo/img', url.split('/').pop() ?? '');
    return new Response(readFileSync(file), { headers: { 'content-type': 'image/png' } });
  });
}

/** A caseStore that records every call; it is the only thing the seed may write through. */
function recordingDeps() {
  const calls: { name: string; args: unknown[] }[] = [];
  let n = 0;
  const caseStore = new Proxy({}, {
    get: (_t, name: string) => async (...args: unknown[]) => {
      calls.push({ name, args });
      if (name === 'createCase') return { id: 'case-1', code: 'NT-7K4Q' };
      if (name === 'addEvidence') return { id: `ev-${++n}`, ...(args[0] as object) };
      if (name === 'upsertRegistry') return { id: 'reg-1', caseId: 'case-1', ...(args[0] as object) };
      return undefined;
    },
  }) as SeedCaseStore;
  const session = { setPin: vi.fn(async () => {}), unlock: vi.fn(async () => true) };
  const bus = { emit: vi.fn() };
  const contribute = vi.fn(async () => {});
  const ui = { setUnder18: vi.fn() };
  const deps: SeedDeps = { caseStore, session, bus, ui, manifests: [{ id: 'monitor', demo: { contribute } }, { id: 'home' }] };
  const named = (name: string) => calls.filter((c) => c.name === name);
  return { deps, calls, named, session, bus, contribute, ui };
}

beforeEach(stubPictureFetch);
afterEach(() => vi.unstubAllGlobals());

describe('scenario data (spec 5.1)', () => {
  it('has exactly the six scenarios, each opening at its route', () => {
    expect(IDS.sort()).toEqual(['s1-fake-page', 's2-threat-shared-phone', 's3-minor-sextortion', 's4-male-sextortion', 's5-police-refuse', 's6-university']);
    expect(Object.values(SCENARIOS).map((s) => s.opensAt)).toEqual(['/app/home', '/app', '/app/age', '/app/threat', '/app/spread/link', '/app/plan']);
  });

  it('stores no triage for S3, only the in-memory under-18 answer', () => {
    expect(SCENARIOS['s3-minor-sextortion'].triage).toBeNull();
    expect(SCENARIOS['s3-minor-sextortion'].extras).toEqual({ under18: 'yes' });
  });

  it('keeps the plurality of proposal 8.1: a man, a minor, a gender-diverse person and a shared phone', () => {
    expect(SCENARIOS['s4-male-sextortion'].triage?.survivorGender).toBe('man');
    expect(SCENARIOS['s5-police-refuse'].triage?.survivorGender).toBe('other');
    expect(SCENARIOS['s2-threat-shared-phone'].triage?.sharedPhone).toBe(true);
  });

  it('uses only obviously fake links', () => {
    const urls = JSON.stringify(SCENARIOS).match(/https:\/\/[^"]+/g) ?? [];
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(u).toMatch(/fake\.page\.demo|\/demo[._]|t\.me\/demo_/);
  });
});

describe('seed.ts', () => {
  it('never touches Dexie or the store tables directly', () => {
    expect(seedSource).not.toMatch(/from ['"]dexie['"]|store\/db/);
  });

  it.each(IDS)('%s loads and returns its route', async (id) => {
    const r = recordingDeps();
    expect(await loadScenario(id, r.deps)).toBe(SCENARIOS[id].opensAt);
    expect(r.calls[0].name).toBe('wipeAll'); // always starts from an empty store
    expect(r.bus.emit).toHaveBeenCalledWith('demo:loaded', { scenario: id });
  });

  it('S3 creates no case, sets no PIN and writes nothing', async () => {
    const r = recordingDeps();
    await loadScenario('s3-minor-sextortion', r.deps);
    expect(r.calls.map((c) => c.name)).toEqual(['wipeAll']);
    expect(r.session.setPin).not.toHaveBeenCalled();
    expect(r.contribute).not.toHaveBeenCalled();
    expect(r.ui.setUnder18).toHaveBeenCalledWith(true); // "Yes" preselected, in memory only
  });

  it('every scenario but S3 has records', () => {
    expect(IDS.filter((id) => !SCENARIOS[id].records)).toEqual(['s3-minor-sextortion']);
  });

  it('S2 seals two threat screenshots and adds no registry entry', async () => {
    const r = recordingDeps();
    await loadScenario('s2-threat-shared-phone', r.deps);
    const items = r.named('addEvidence').map((c) => c.args[0] as { source: string; kind: string });
    expect(items).toEqual([expect.objectContaining({ source: 'threat', kind: 'screenshot' }), expect.objectContaining({ source: 'threat', kind: 'screenshot' })]);
    expect(r.named('upsertRegistry')).toHaveLength(0);
  });

  it('S4 seals one threat screenshot and records that he already paid', async () => {
    const r = recordingDeps();
    await loadScenario('s4-male-sextortion', r.deps);
    expect(r.named('addEvidence')).toHaveLength(1);
    expect(r.named('setExt')[0].args).toEqual(['threat', { paid: true }]);
  });

  it('S6 seeds one link item and leaves monitoring alone (off by default)', async () => {
    const r = recordingDeps();
    await loadScenario('s6-university', r.deps);
    expect(r.named('addEvidence').map((c) => (c.args[0] as { kind: string }).kind)).toEqual(['link']);
    expect(r.named('setMonitoring')).toHaveLength(0);
  });

  it('S1 seeds the case, 4 evidence items, the registry, the map and the ladder, then lets modules contribute', async () => {
    const r = recordingDeps();
    await loadScenario('s1-fake-page', r.deps);
    expect(r.session.setPin).toHaveBeenCalledWith('2468');
    expect(r.named('updateCase')[0].args[0]).toEqual({ demo: 's1-fake-page' });
    expect(r.named('addEvidence')).toHaveLength(4);

    const [shot, blob] = r.named('addEvidence')[1].args as [{ sha256: string; receipt: { sha256: string; sig: string } }, Blob];
    expect(blob).toBeInstanceOf(Blob);                 // the picture is sealed locally as an encrypted blob
    expect(shot.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(shot.receipt.sha256).toBe(shot.sha256);
    expect(shot.receipt.sig).toMatch(/^[0-9a-f]{64}$/);

    const [entry] = r.named('upsertRegistry')[0].args as [{ label: string; username: string; evidenceIds: string[] }];
    expect(entry).toMatchObject({ label: 'observed', username: '@fake_profile_21', evidenceIds: ['ev-1', 'ev-2'] });

    const [nodes] = r.named('upsertNodes')[0].args as [{ id: string; evidenceId: string }[]];
    const [edges] = r.named('upsertEdges')[0].args as [{ from: string; to: string; hamming: number }[]];
    expect(nodes.map((x) => x.evidenceId)).toEqual(['ev-2', 'ev-3', 'ev-4']);
    expect(edges.map((e) => [e.from, e.to, e.hamming])).toEqual([['case-1-page', 'case-1-g1', 3], ['case-1-page', 'case-1-g2', 5]]);

    const [steps] = r.named('setLadder')[0].args as [{ id: string; status: string }[]];
    expect(steps[0]).toEqual({ id: 'platform_report', status: 'in_progress' });
    expect(r.contribute).toHaveBeenCalledWith('case-1', 's1-fake-page');
  });

  it('S5 marks the police step refused and seeds no map', async () => {
    const r = recordingDeps();
    await loadScenario('s5-police-refuse', r.deps);
    const [steps] = r.named('setLadder')[0].args as [{ id: string; status: string; note?: string }[]];
    expect(steps.find((s) => s.id === 'pcsw_complaint')).toMatchObject({ status: 'escalated', note: 'police_refused' });
    expect(r.named('upsertNodes')[0].args[0]).toEqual([]);
  });
});

// Runs by itself once p0-sara's store is merged: the real, encrypted store on fake-indexeddb.
const realStore = import.meta.glob(['../store/index.ts', '../store/caseStore.ts']);
describe.skipIf(Object.keys(realStore).length === 0)('seed on the real caseStore', () => {
  it.each(IDS)('%s loads', async (id) => {
    expect(await loadScenario(id)).toBe(SCENARIOS[id].opensAt);
  });

  it('S4 leaves threat.paid in the encrypted case', async () => {
    await loadScenario('s4-male-sextortion');
    const { caseStore } = await import('../store');
    expect(await caseStore.getExt('threat')).toEqual({ paid: true });
  });
});
