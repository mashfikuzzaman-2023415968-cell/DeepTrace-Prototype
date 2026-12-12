/**
 * `caseStore` (spec 4.2): the ONLY door to case data. Every value is AES-GCM encrypted with the session key before
 * it touches IndexedDB, and every call except `wipeAll` throws `LockedError` while locked (fail closed).
 * Everything is scoped to the active case: there is no function that reads across cases (FR-14.5).
 */
import type {
  Case, CheckIn, CustodyAction, CustodyEntry, DistEdge, DistNode, EvidenceItem, Handover, LadderStep, Lang, ModuleId,
  MonitoringAlert, MonitoringSettings, Plan, RegistryEntry, TriageAnswers,
} from '../contracts';
import { open, openJson, seal, sealJson } from '../crypto';
import { entryHash, verifyChain, ZERO_HASH } from './custody';
import { db, table, type TableName } from './db';
import { currentKey, session } from './session';

// Events are Taeen's core/events.ts (spec 4.3). Found by glob so the vault builds before the spine is merged;
// until then emitting is a no-op.
type Bus = { emit(k: string, p: object): void };
const bus = Object.values(import.meta.glob<{ bus: Bus }>('../events.ts', { eager: true }))[0]?.bus;
const emit = (k: string, p: object = {}) => bus?.emit(k, p);

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L: easy to read aloud and type

// --- encrypted row helpers ---------------------------------------------------------------------------------
/** Writes one encrypted row. Refuses to overwrite a row that belongs to another case (FR-14.5: cases never mix). */
async function put(t: TableName, id: string, caseId: string, value: unknown): Promise<void> {
  const existing = await table(t).get(id);
  if (existing && existing.caseId !== caseId) throw new Error('row belongs to another case');
  const { iv, ct } = await sealJson(currentKey(), value);
  await table(t).put({ id, caseId, iv, ct });
}

/** Reads one row, but only if it belongs to `caseId`: an id from another case reads as missing. */
async function get<T>(t: TableName, id: string, caseId: string): Promise<T | undefined> {
  const key = currentKey();
  const row = await table(t).get(id);
  return row && row.caseId === caseId ? openJson<T>(key, row.iv, row.ct) : undefined;
}

async function list<T>(t: TableName, caseId: string): Promise<T[]> {
  const key = currentKey();
  const rows = await table(t).where('caseId').equals(caseId).toArray();
  return Promise.all(rows.map((r) => openJson<T>(key, r.iv, r.ct)));
}

async function activeCaseId(): Promise<string | null> {
  const key = currentKey();
  const row = await db.kv.get('activeCaseId');
  return row?.ct ? openJson<string>(key, row.iv, row.ct) : null;
}

async function requireCase(): Promise<string> {
  const id = await activeCaseId();
  if (!id) throw new Error('no active case');
  return id;
}

function newCode(): string {
  let code = 'NT-';
  while (code.length < 7) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b < 248) code += CODE_CHARS[b % 31]; // 248 = 8 x 31: rejecting the rest keeps every character equally likely
  }
  return code;
}

/** Blob bytes; FileReader where `Blob.arrayBuffer` is missing (older WebViews, jsdom). */
function readBytes(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as ArrayBuffer);
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(blob);
  });
}

// Custody appends run one at a time, so two quick appends can never both chain onto the same previous entry.
let custodyQueue: Promise<unknown> = Promise.resolve();

async function readCustody(caseId: string): Promise<CustodyEntry[]> {
  // The order number lives inside the ciphertext, so the storage panel shows no readable order or time.
  const rows = await list<{ seq: number; entry: CustodyEntry }>('custody', caseId);
  return rows.sort((a, b) => a.seq - b.seq).map((r) => r.entry);
}

/** The case store of spec 4.2. */
export const caseStore = {
  /** Creates a case with a fresh code (like "NT-7K4Q") and makes it the active case. */
  async createCase(lang: Lang): Promise<Case> {
    const c: Case = { id: crypto.randomUUID(), code: newCode(), createdAt: new Date().toISOString(), lang, triage: null,
      contact: { channel: 'none' }, ext: {} };
    await put('cases', c.id, c.id, c);
    const { iv, ct } = await sealJson(currentKey(), c.id);
    await db.kv.put({ id: 'activeCaseId', caseId: '', iv, ct });
    emit('case:created', { caseId: c.id });
    return c;
  },

  /** The active case, or null if none was created yet. */
  async getActiveCase(): Promise<Case | null> {
    const id = await activeCaseId();
    return id ? (await get<Case>('cases', id, id)) ?? null : null;
  },

  /** Changes case fields; `id` and `ext` cannot be changed here. */
  async updateCase(patch: Partial<Omit<Case, 'id' | 'ext'>>): Promise<Case> {
    const id = await requireCase();
    const current = await get<Case>('cases', id, id);
    if (!current) throw new Error('no active case');
    const next: Case = { ...current, ...patch, id: current.id, ext: current.ext }; // id and ext stay, even for untyped callers
    await put('cases', id, id, next);
    return next;
  },

  /** Saves the intake answers. */
  async updateTriage(t: TriageAnswers): Promise<Case> {
    const c = await this.updateCase({ triage: t });
    emit('triage:updated', { caseId: c.id });
    return c;
  },

  /** A module's own free-form data (`case.ext[module]`). */
  async getExt<T>(m: ModuleId): Promise<T | undefined> {
    return (await this.getActiveCase())?.ext[m] as T | undefined;
  },

  /** Writes a module's own free-form data. Only that module should call it for its id. */
  async setExt<T>(m: ModuleId, v: T): Promise<void> {
    const id = await requireCase();
    const c = await get<Case>('cases', id, id);
    if (!c) throw new Error('no active case');
    await put('cases', id, id, { ...c, ext: { ...c.ext, [m]: v } });
  },

  /** Seals an evidence item (and its picture, encrypted, if given) and appends custody `sealed`. */
  async addEvidence(item: Omit<EvidenceItem, 'id' | 'caseId' | 'sealedAt'>, blob?: Blob): Promise<EvidenceItem> {
    const caseId = await requireCase();
    const ev: EvidenceItem = { ...item, id: crypto.randomUUID(), caseId, sealedAt: new Date().toISOString() };
    if (blob) {
      ev.blobId = crypto.randomUUID();
      const { iv, ct } = await seal(currentKey(), await readBytes(blob));
      await table('blobs').put({ id: ev.blobId, caseId, iv, ct });
      ev.mime ??= blob.type || undefined;
    }
    await put('evidence', ev.id, caseId, ev);
    await this.appendCustody({ evidenceId: ev.id, action: 'sealed', detail: ev.sha256 ? 'sha256 of file recorded' : `${ev.kind} recorded` });
    emit('evidence:sealed', { evidenceId: ev.id });
    return ev;
  },

  /** Updates only context, receipt, signals, nsfw or the AI embedding (CP-14). Hashes, blob and seal time never change after sealing. */
  async updateEvidence(id: string, patch: Partial<Pick<EvidenceItem, 'context' | 'receipt' | 'signals' | 'nsfw' | 'embedding'>>): Promise<EvidenceItem> {
    const caseId = await requireCase();
    const ev = await get<EvidenceItem>('evidence', id, caseId);
    if (!ev) throw new Error('evidence not found');
    const allowed = Object.fromEntries(Object.entries(patch).filter(([k]) => ['context', 'receipt', 'signals', 'nsfw', 'embedding'].includes(k)));
    const next = { ...ev, ...allowed };
    await put('evidence', id, caseId, next);
    emit('evidence:updated', { evidenceId: id });
    return next;
  },

  /** Evidence of the active case. */
  async listEvidence(): Promise<EvidenceItem[]> {
    return list<EvidenceItem>('evidence', await requireCase());
  },

  /** The decrypted picture of an item, local only; null if it has none. */
  async getBlob(evidenceId: string): Promise<Blob | null> {
    const caseId = await requireCase();
    const ev = await get<EvidenceItem>('evidence', evidenceId, caseId);
    const row = ev?.blobId ? await table('blobs').get(ev.blobId) : undefined;
    if (!ev || !row || row.caseId !== caseId) return null;
    return new Blob([await open(currentKey(), row.iv, row.ct)], { type: ev.mime ?? '' });
  },

  /** Appends a hash-chained custody entry (FR-3.6). Entries are never edited or removed. */
  appendCustody(e: { evidenceId?: string; action: CustodyAction; detail: string }): Promise<CustodyEntry> {
    const run = custodyQueue.then(async () => {
      const caseId = await requireCase();
      const chain = await readCustody(caseId);
      const prevHash = chain.at(-1)?.entryHash ?? ZERO_HASH;
      const base = { id: crypto.randomUUID(), caseId, ...(e.evidenceId ? { evidenceId: e.evidenceId } : {}),
        at: new Date().toISOString(), action: e.action, detail: e.detail };
      const entry: CustodyEntry = { ...base, prevHash, entryHash: await entryHash(prevHash, base) };
      await put('custody', entry.id, caseId, { seq: chain.length + 1, entry });
      return entry;
    });
    custodyQueue = run.catch(() => undefined); // one failure must not block later appends
    return run;
  },

  /** The custody log in order. */
  async listCustody(): Promise<CustodyEntry[]> {
    return readCustody(await requireCase());
  },

  /** Recomputes the chain; `brokenAt` names the first entry that does not match. */
  async verifyCustody(): Promise<{ ok: boolean; brokenAt?: string }> {
    return verifyChain(await this.listCustody());
  },

  /** Adds or replaces a registry entry of the active case. */
  async upsertRegistry(e: Omit<RegistryEntry, 'caseId' | 'id'> & { id?: string }): Promise<RegistryEntry> {
    const caseId = await requireCase(); // `put` refuses an id that belongs to another case
    const entry: RegistryEntry = { ...e, id: e.id ?? crypto.randomUUID(), caseId };
    await put('registry', entry.id, caseId, entry);
    emit('registry:changed', { id: entry.id });
    return entry;
  },

  /** Registry entries of the active case only: no cross-case query exists. */
  async listRegistry(): Promise<RegistryEntry[]> {
    return list<RegistryEntry>('registry', await requireCase());
  },

  /** Removes a registry entry of the active case. */
  async removeRegistry(id: string): Promise<void> {
    const caseId = await requireCase();
    if ((await table('registry').get(id))?.caseId !== caseId) return;
    await table('registry').delete(id);
    emit('registry:changed', { id });
  },

  /** Saves the plan of the active case. */
  async setPlan(p: Plan): Promise<void> {
    const caseId = await requireCase();
    await put('plans', caseId, caseId, p);
    emit('plan:updated');
  },

  /** The plan, or null before one was made. */
  async getPlan(): Promise<Plan | null> {
    const caseId = await requireCase();
    return (await get<Plan>('plans', caseId, caseId)) ?? null;
  },

  /** Saves the escalation ladder. */
  async setLadder(s: LadderStep[]): Promise<void> {
    const caseId = await requireCase();
    await put('ladder', caseId, caseId, s);
    emit('ladder:updated');
  },

  /** The ladder steps; empty before the ladder module writes them. */
  async getLadder(): Promise<LadderStep[]> {
    const caseId = await requireCase();
    return (await get<LadderStep[]>('ladder', caseId, caseId)) ?? [];
  },

  /** Replaces the check-in schedule. */
  async setCheckIns(c: CheckIn[]): Promise<void> {
    const caseId = await requireCase();
    await put('checkins', caseId, caseId, c);
  },

  /** The check-in schedule. */
  async listCheckIns(): Promise<CheckIn[]> {
    const caseId = await requireCase();
    return (await get<CheckIn[]>('checkins', caseId, caseId)) ?? [];
  },

  /** Records a hand-over. */
  async addHandover(h: Handover): Promise<void> {
    const caseId = await requireCase();
    await put('handovers', h.id, caseId, { ...h, caseId });
  },

  /** Hand-overs of the active case. */
  async listHandovers(): Promise<Handover[]> {
    return list<Handover>('handovers', await requireCase());
  },

  /** Updates a hand-over (status, ack). */
  async updateHandover(id: string, patch: Partial<Handover>): Promise<void> {
    const caseId = await requireCase();
    const h = await get<Handover>('handovers', id, caseId);
    if (!h) throw new Error('hand-over not found');
    await put('handovers', id, caseId, { ...h, ...patch, id, caseId });
  },

  /** Monitoring settings; off by default (FR-15.1) when none were saved. */
  async getMonitoring(): Promise<MonitoringSettings> {
    const caseId = await requireCase();
    return (await get<MonitoringSettings>('monitoring', caseId, caseId))
      ?? { caseId, enabled: false, sources: [], paused: false, notifications: 'off' };
  },

  /** Saves monitoring settings. Writes only the monitoring table: stopping never deletes evidence (FR-15.2). */
  async setMonitoring(s: MonitoringSettings): Promise<void> {
    const caseId = await requireCase();
    await put('monitoring', caseId, caseId, { ...s, caseId });
    emit('monitoring:changed', { enabled: s.enabled });
  },

  /** Adds or replaces a monitoring alert. */
  async upsertAlert(a: MonitoringAlert): Promise<void> {
    const caseId = await requireCase();
    await put('alerts', a.id, caseId, { ...a, caseId });
  },

  /** Alerts of the active case. */
  async listAlerts(): Promise<MonitoringAlert[]> {
    return list<MonitoringAlert>('alerts', await requireCase());
  },

  /** Adds or replaces distribution-map nodes. */
  async upsertNodes(n: DistNode[]): Promise<void> {
    const caseId = await requireCase();
    for (const node of n) await put('nodes', node.id, caseId, { ...node, caseId });
  },

  /** Adds or replaces distribution-map edges. */
  async upsertEdges(e: DistEdge[]): Promise<void> {
    const caseId = await requireCase();
    for (const edge of e) await put('edges', edge.id, caseId, { ...edge, caseId });
  },

  /** The distribution map of the active case. */
  async getGraph(): Promise<{ nodes: DistNode[]; edges: DistEdge[] }> {
    const caseId = await requireCase();
    return { nodes: await list<DistNode>('nodes', caseId), edges: await list<DistEdge>('edges', caseId) };
  },

  /**
   * Delete all (FR-1.5, FR-12.1): removes the whole database, local and session storage, and locks.
   * The one call allowed while locked: deleting reveals nothing, and it must work from any state.
   */
  async wipeAll(): Promise<void> {
    session.lock();
    await db.delete({ disableAutoOpen: false }); // the next use simply starts a fresh, empty database
    localStorage.clear();
    sessionStorage.clear();
    emit('store:wiped');
  },
};
