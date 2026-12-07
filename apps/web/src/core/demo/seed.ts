/**
 * `loadScenario(id)` (spec 5.1): wipe, PIN 2468, create the case, write the records, let every module add its
 * own demo data, announce `demo:loaded`, and return the route to open.
 *
 * Writes go **only** through `caseStore` and `session` (spec 4.2), never Dexie, so the seeded data is
 * encrypted exactly like a survivor's. The vault (p0-sara), events and module discovery (p0-taeen) are loaded by
 * glob, so this file builds before their PRs are merged; until then `loadScenario` fails loudly instead of
 * half-loading.
 */
import type {
  Case, CustodyAction, DistEdge, DistNode, EvidenceItem, HashReceipt, Lang, LadderStep, ModuleId, RegistryEntry, ScenarioId,
  TriageAnswers,
} from '../contracts';
import { useUi } from '../state/ui';
import { demoHash } from './hashes';
import { SCENARIOS, type SeedEvidence } from './scenarios';

/** The part of `caseStore` (spec 4.2) the seed uses, with its exact signatures. */
export interface SeedCaseStore {
  wipeAll(): Promise<void>;
  createCase(lang: Lang): Promise<Case>;
  updateCase(patch: Partial<Omit<Case, 'id' | 'ext'>>): Promise<Case>;
  updateTriage(t: TriageAnswers): Promise<Case>;
  addEvidence(item: Omit<EvidenceItem, 'id' | 'caseId' | 'sealedAt'>, blob?: Blob): Promise<EvidenceItem>;
  appendCustody(e: { evidenceId?: string; action: CustodyAction; detail: string }): Promise<unknown>;
  upsertRegistry(e: Omit<RegistryEntry, 'caseId' | 'id'> & { id?: string }): Promise<RegistryEntry>;
  upsertNodes(n: DistNode[]): Promise<void>;
  upsertEdges(e: DistEdge[]): Promise<void>;
  setLadder(s: LadderStep[]): Promise<void>;
  setExt<T>(m: ModuleId, v: T): Promise<void>;
}
/** The part of `session` (spec 4.2) the seed uses. */
export interface SeedSession { setPin(pin: string): Promise<void>; unlock(pin: string): Promise<boolean> }
type Bus = { emit(k: 'demo:loaded', p: { scenario: ScenarioId }): void };
type Manifest = { id: string; demo?: { contribute(caseId: string, s: ScenarioId): Promise<void> } };
/** The in-memory UI flags the seed may preset (core/state/ui); never written to storage. */
type Ui = { setUnder18(v: boolean): void };

/** The demo PIN of every seeded case (spec 5.1). */
export const DEMO_PIN = '2468';
// DEMO ONLY: the API's default secret (apps/api/app/core/settings.py), so a seeded receipt verifies on the demo server.
const DEMO_RECEIPT_SECRET = 'demo-only-secret';

const stores = import.meta.glob<{ caseStore?: SeedCaseStore; session?: SeedSession }>(
  ['../store/index.ts', '../store/caseStore.ts', '../store/session.ts'],
);
const spine = import.meta.glob<{ bus?: Bus; manifests?: Manifest[] }>(['../events.ts', '../module.ts']);

/** Finds a named export in whichever matched file has it; throws (fail closed) when the owner's code is not merged. */
async function need<M, K extends keyof M>(files: Record<string, () => Promise<M>>, name: K): Promise<NonNullable<M[K]>> {
  for (const load of Object.values(files)) {
    const found = (await load())[name];
    if (found) return found;
  }
  throw new Error(`demo seed: core ${String(name)} is not merged yet`);
}

async function sha256Hex(data: BufferSource | string): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return hex(await crypto.subtle.digest('SHA-256', bytes));
}

function hex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** A receipt exactly like POST /api/receipts would sign it: HMAC-SHA-256(secret, sha256 + "|" + serverTime). */
async function demoReceipt(sha256: string): Promise<HashReceipt> {
  const serverTime = new Date().toISOString();
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(DEMO_RECEIPT_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${sha256}|${serverTime}`)));
  return { sha256, serverTime, sig };
}

/** Builds one evidence item; a bundled picture is fetched (same origin) and sealed as the encrypted blob. */
async function evidenceItem(e: SeedEvidence): Promise<{ item: Omit<EvidenceItem, 'id' | 'caseId' | 'sealedAt'>; blob?: Blob }> {
  const item: Omit<EvidenceItem, 'id' | 'caseId' | 'sealedAt'> = { kind: e.kind, source: e.source, nsfw: e.nsfw, context: e.context };
  if (e.phashKey) {
    const phash = demoHash(e.phashKey);
    if (phash) item.phash = phash;
    else console.warn(`demo seed: no lock value for ${e.phashKey} yet; pHash left empty`);
  }
  if (!e.picture) return { item };
  const bytes = await (await fetch(e.picture)).arrayBuffer();
  const blob = new Blob([bytes], { type: 'image/png' });
  item.sha256 = await sha256Hex(bytes);
  item.mime = 'image/png';
  item.bytes = bytes.byteLength;
  if (e.receipt) item.receipt = await demoReceipt(item.sha256);
  return { item, blob };
}

/** What the seed talks to. Tests may pass their own; the app always uses the real core files. */
export interface SeedDeps { caseStore: SeedCaseStore; session: SeedSession; bus: Bus; manifests: Manifest[]; ui: Ui }

/** Loads a fictional scenario into a fresh, unlocked store and returns the route it opens at. */
export async function loadScenario(id: ScenarioId, deps: Partial<SeedDeps> = {}): Promise<string> {
  const scenario = SCENARIOS[id];
  if (!scenario) throw new Error(`unknown scenario ${id}`);
  const caseStore = deps.caseStore ?? await need(stores, 'caseStore');
  const session = deps.session ?? await need(stores, 'session');
  const bus = deps.bus ?? await need(spine, 'bus');
  const manifests = deps.manifests ?? await need(spine, 'manifests');
  const ui = deps.ui ?? useUi.getState();

  await caseStore.wipeAll();
  if (!scenario.triage) {
    // S3, the child path: no PIN, no case, nothing written (FR-2.2). "Yes" is preselected in memory only.
    ui.setUnder18(scenario.extras.under18 === 'yes' || scenario.extras.under18 === 'unsure');
    bus.emit('demo:loaded', { scenario: id });
    return scenario.opensAt;
  }

  await session.setPin(DEMO_PIN);
  if (!(await session.unlock(DEMO_PIN))) throw new Error('demo seed: PIN 2468 rejected');
  const created = await caseStore.createCase('bn');
  await caseStore.updateCase({ demo: id });
  await caseStore.updateTriage(scenario.triage);

  const r = scenario.records;
  if (r) {
    const evidenceIds: Record<string, string> = {};
    for (const e of r.evidence) {
      const { item, blob } = await evidenceItem(e);
      const saved = await caseStore.addEvidence(item, blob); // custody 'sealed' is appended by the store
      evidenceIds[e.key] = saved.id;
      if (item.receipt) await caseStore.appendCustody({ evidenceId: saved.id, action: 'receipt_attached', detail: 'server time receipt (demo)' });
    }
    for (const { evidenceKeys, ...entry } of r.registry) {
      await caseStore.upsertRegistry({ ...entry, evidenceIds: evidenceKeys.map((k) => evidenceIds[k]) });
    }
    // Node ids are scoped to the case so two loads never collide.
    const nodeId = (key: string) => `${created.id}-${key}`;
    await caseStore.upsertNodes(r.nodes.map(({ key, evidenceKey, ...n }) => ({
      ...n, id: nodeId(key), caseId: created.id, ...(evidenceKey ? { evidenceId: evidenceIds[evidenceKey] } : {}),
    })));
    await caseStore.upsertEdges(r.edges.map((e, i) => ({
      ...e, id: `${created.id}-e${i + 1}`, caseId: created.id, from: nodeId(e.from), to: nodeId(e.to),
    })));
    await caseStore.setLadder(r.ladder);
    for (const [m, v] of Object.entries(r.ext ?? {})) await caseStore.setExt(m as ModuleId, v);
  }

  for (const m of manifests) await m.demo?.contribute(created.id, id); // each module adds its own demo data
  bus.emit('demo:loaded', { scenario: id });
  return scenario.opensAt;
}
