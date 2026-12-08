/**
 * `buildPackSummary` (spec 4.2, contracts.ts `PackSummary`): what a partner may ever receive. No pixels, no
 * `blobId`, no PIN. Every object is built field by field from an allow-list, never by spreading a stored item, so
 * nothing that was not chosen on purpose can leave the phone with a pack or a hand-over.
 * First used by the evidence pack (p3-taeen) and the hand-over (p3-sara).
 */
import type { EvidenceContext, EvidenceItem, PackSummary, PackVariant, RegistryEntry } from '../contracts';
import { caseStore } from './caseStore';

/** The fields of a stored context that a pack may carry (contracts.ts `EvidenceContext`). */
const CONTEXT_KEYS: (keyof EvidenceContext)[] = ['url', 'platform', 'account', 'firstSeenAt', 'caption', 'note'];

/** A copy of a context with only its known, set fields. */
function context(c: EvidenceContext): EvidenceContext {
  return Object.fromEntries(CONTEXT_KEYS.filter((k) => c[k] !== undefined).map((k) => [k, c[k]])) as EvidenceContext;
}

/** One evidence line: fingerprints, seal time and context. No other field exists on this object. */
function evidenceLine(e: EvidenceItem): PackSummary['evidence'][number] {
  return {
    ...(e.sha256 ? { sha256: e.sha256 } : {}),
    ...(e.phash ? { phash: e.phash } : {}),
    sealedAt: e.sealedAt,
    context: context(e.context),
  };
}

/** One registry line: its single label, the platform and the public names that were recorded. */
function registryLine(r: RegistryEntry): PackSummary['registry'][number] {
  return {
    label: r.label,
    platform: r.platform,
    ...(r.username ? { username: r.username } : {}),
    ...(r.postUrl ? { postUrl: r.postUrl } : {}),
  };
}

/** The stored items behind a list of ids, in the caller's order. An unknown or repeated id adds nothing. */
function pick<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((it) => [it.id, it]));
  return [...new Set(ids)].flatMap((id) => {
    const it = byId.get(id);
    return it ? [it] : [];
  });
}

/**
 * Builds the summary of a pack or hand-over from the active case.
 * A registry entry goes in only when its id was chosen and its `includeIn` holds this pack's variant (FR-14.4).
 * `signalsIncluded` is true only when the caller asked and a chosen item carries a signal marked for the pack (FR-4.4).
 * Throws `LockedError` while locked, and when there is no active case.
 */
export async function buildPackSummary(o: {
  variant: PackVariant; evidenceIds: string[]; registryIds: string[]; includeSignals: boolean;
}): Promise<PackSummary> {
  const c = await caseStore.getActiveCase();
  if (!c) throw new Error('no active case');
  const [evidence, registry, plan] = await Promise.all([caseStore.listEvidence(), caseStore.listRegistry(), caseStore.getPlan()]);
  const chosen = pick(evidence, o.evidenceIds); // only the active case's items: an id of another case resolves to nothing
  return {
    caseCode: c.code,
    situations: [...(c.triage?.situations ?? [])],
    firedRules: [...(plan?.firedRules ?? [])],
    evidence: chosen.map(evidenceLine),
    registry: pick(registry, o.registryIds).filter((r) => r.includeIn.includes(o.variant)).map(registryLine),
    signalsIncluded: o.includeSignals && chosen.some((e) => e.signals?.includeInPack === true),
  };
}
