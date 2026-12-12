// The threat module's own data, kept in `case.ext.threat` through caseStore (spec 4.1: module-owned free-form data).
import type { EvidenceItem, Platform, RegistryEntry, TriageAnswers } from '@/core/contracts';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';

/** What the survivor tapped in B1 (proposal 6.5). "I already paid or sent" is kept as `paid`, as the S4 seed writes it.
 * `identity`: a threat to reveal gender identity or sexuality (FR-2.7, rule R17, CP-14). */
export type ThreatKind = 'share' | 'money' | 'more' | 'identity';

/** Everything the threat path remembers. Nothing here is pre-filled: an absent field means "not answered". */
export interface ThreatExt {
  kinds?: ThreatKind[];
  paid?: boolean;
  /** B2: does the person live with the survivor or use her phone? */
  closeBy?: 'yes' | 'no';
  /** B4 ticks, keyed `platform.item`. */
  checklist?: Record<string, true>;
}

/** Money or more pictures were asked for, or already given: sextortion mode (R5). */
export const wantsMoney = (ext: ThreatExt) => !!ext.paid || !!ext.kinds?.some((k) => k === 'money' || k === 'more');

/** B2: the person lives with her or uses her phone. The B2 answer wins; skipped, the intake's shared-phone answer counts. */
export const isCloseBy = (ext: ThreatExt, triage: TriageAnswers | null) =>
  ext.closeBy === 'yes' || (ext.closeBy !== 'no' && !!triage?.sharedPhone);

/** The saved answers, or an empty object when there is no case, the vault is locked, or nothing was saved yet. */
export async function loadThreat(): Promise<ThreatExt> {
  try {
    return (await caseStore.getExt<ThreatExt>('threat')) ?? {};
  } catch {
    return {};
  }
}

// Saves run one after another: two quick taps each read-then-write the whole object, and must not lose each other.
let queue: Promise<unknown> = Promise.resolve();

/** Merges a change into `case.ext.threat`. Under 18 nothing is written (the child path stores nothing, proposal 8.4). */
export function saveThreat(patch: Partial<ThreatExt>): Promise<ThreatExt> {
  const run = queue.then(async () => {
    if (useUi.getState().under18) return { ...patch };
    const next = { ...(await loadThreat()), ...patch };
    try {
      await caseStore.setExt('threat', next);
    } catch {
      // no case yet: the answer lives on this screen only
    }
    return next;
  });
  queue = run;
  return run;
}

/** One account named in sealed threats, with the evidence that shows it. */
export interface ThreatAccount { platform: Platform; account: string; items: EvidenceItem[]; firstSeen: string }

/** The accounts named in sealed threats, one per platform and account. */
export function threatAccounts(evidence: EvidenceItem[]): ThreatAccount[] {
  const out = new Map<string, ThreatAccount>();
  for (const e of evidence) {
    const { account, platform = 'other' } = e.context;
    if (e.source !== 'threat' || !account) continue;
    const key = `${platform}|${account}`;
    const seen = e.context.firstSeenAt ?? e.sealedAt;
    const hit = out.get(key) ?? { platform, account, items: [], firstSeen: seen };
    hit.items.push(e);
    if (seen < hit.firstSeen) hit.firstSeen = seen; // ISO dates sort as text
    out.set(key, hit);
  }
  return [...out.values()];
}

/** Whether the registry already holds this account on this platform. */
export const inRegistry = (registry: RegistryEntry[], platform: string, account: string) =>
  registry.some((r) => r.platform === platform && r.username === account);

/** The registry module's guard, read through its public api (spec 4.3). An empty list means the entry may be saved. */
type RegistryApi = { validateEntry: (draft: Omit<RegistryEntry, 'id' | 'caseId'>) => string[] };

/** Thrown when the registry's guard refuses an entry; nothing is saved. */
export class RegistryRefused extends Error {
  readonly errors: string[];
  constructor(errors: string[]) {
    super(`registry refused: ${errors.join(', ')}`);
    this.errors = errors;
  }
}

/**
 * B3: adds the account to the case's registry with exactly one label, Survivor-reported (FR-14.2). Not in any pack
 * until chosen. The registry's own rules run first; a refused entry is never saved.
 */
export async function addSurvivorReported(a: ThreatAccount, money: boolean): Promise<RegistryEntry> {
  const draft: Omit<RegistryEntry, 'id' | 'caseId'> = {
    username: a.account,
    platform: a.platform,
    observedAt: a.firstSeen,
    incident: money ? 'money_demand' : 'threat',
    label: 'survivor_reported',
    evidenceIds: a.items.map((e) => e.id),
    includeIn: [],
  };
  const errors = getModuleApi<RegistryApi>('registry')?.validateEntry(draft) ?? [];
  if (errors.length) throw new RegistryRefused(errors);
  return caseStore.upsertRegistry(draft);
}
