/**
 * The on-device database (spec 4.2): IndexedDB named `notes` (neutral, like the app's tab title), via Dexie.
 * Every table holds rows `{id, caseId, iv, ct}`: `ct` is the AES-GCM ciphertext of the JSON, so a person who
 * opens the browser's storage panel sees only ids and random bytes. Only `id` and `caseId` are indexed.
 */
import Dexie, { type Table } from 'dexie';
import type { Bytes } from '../crypto';

/** One encrypted row. */
export interface Row { id: string; caseId: string; iv: Bytes; ct: ArrayBuffer }
/** A `kv` row: `salt` keeps its bytes in `iv` unencrypted (it is needed before any key exists); `check` and `activeCaseId` are encrypted. */
export interface KvRow { id: 'salt' | 'check' | 'activeCaseId'; caseId: ''; iv: Bytes; ct?: ArrayBuffer }

/** All 14 tables, declared once in P0 so no module ever needs a schema change. */
export const TABLES = ['cases', 'evidence', 'blobs', 'custody', 'registry', 'plans', 'ladder', 'checkins', 'handovers',
  'monitoring', 'alerts', 'nodes', 'edges', 'kv'] as const;
/** The name of a data table (everything except `kv`). */
export type TableName = Exclude<(typeof TABLES)[number], 'kv'>;

class NotesDb extends Dexie {
  kv!: Table<KvRow, string>;
  constructor() {
    super('notes');
    this.version(1).stores(Object.fromEntries(TABLES.map((t) => [t, 'id, caseId'])));
  }
}

/** The single Dexie instance. Only `core/store` touches it; modules go through `caseStore`. */
export const db = new NotesDb();

/** A data table by name. */
export function table(name: TableName): Table<Row, string> {
  return db.table(name);
}
