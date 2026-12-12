// The evidence pack as plain data (spec 8.3, FR-7.1 to 7.4; proposal 9.5). The print page only renders this object.
// Every line is built field by field from an allow-list, like core `buildPackSummary`: no blob, no blobId, no pixels.
import type { PackGraph, PackSummary, CustodyAction, EdgeLabel, EvidenceItem, PackVariant, Platform, RegistryLabel, RuleId, SignalResult, Situation } from '@/core/contracts';
import { caseStore, type Redaction, redactionCounts, redactText, sourceGraph } from '@/core/store';

/** What the person chose on `/app/pack`; saved in `case.ext.pack` so the print page can rebuild the pack. */
export interface PackChoice {
  variant: PackVariant;
  recipient?: string;
  evidenceIds: string[];
  registryIds: string[];
  includeSignals: boolean;
  includeStory: boolean;
  /** CP-14: values ticked to hide in the redaction review (unticked = kept). Absent in packs made before P6. */
  redactions?: Redaction[];
  /** CP-14: the person's own note on each chosen item (off unless ticked). */
  includeNotes?: boolean;
  /** CP-14: the observed source graph, post by post (off unless ticked). */
  includeGraph?: boolean;
}

/** One evidence row: fingerprints, the two times and the public context. No image, ever. */
export interface PackEvidence {
  n: number; kind: EvidenceItem['kind']; sha256?: string; phash?: string; sealedAt: string; receiptAt?: string;
  platform?: Platform; url?: string; account?: string; caption?: string; note?: string;
}

/** Everything the print page shows. */
export interface PackModel {
  caseCode: string; createdAt: string; variant: PackVariant; recipient?: string;
  situations: Situation[]; story?: string;
  evidence: PackEvidence[];
  custody: { ok: boolean; brokenAt?: string; entries: { at: string; action: CustodyAction; n?: number }[] };
  registry: { label: RegistryLabel; platform: Platform; who: string; observedAt: string }[];
  distribution: { posts: number; edges: Partial<Record<EdgeLabel, number>>; earliest?: { label: string; platform: Platform; at: string } };
  signals: { n: number; state: SignalResult['state']; band: SignalResult['band']; reasons: SignalResult['reasons'];
    ai?: Pick<NonNullable<SignalResult['ai']>, 'state' | 'band' | 'reasons'> }[];
  legal: { firedRules: RuleId[]; steps: string[]; cardIds: string[] };
  /** What the redaction review hid, as counts; picture previews are never in a pack, so they always count as hidden. */
  redactions: NonNullable<PackSummary['redactions']>;
  /** The observed source graph, only when the person ticked it and the case has one. */
  graph?: PackGraph;
}

/**
 * Builds the pack from the active case and the person's choice. Only chosen items; a registry entry only when it is
 * chosen and marked for this variant (FR-14.4); signals only when asked and marked for the pack (FR-4.4).
 * Custody lines are kept for the chosen items and for case-wide events.
 */
export async function buildPackModel(choice: PackChoice): Promise<PackModel> {
  const c = await caseStore.getActiveCase();
  if (!c) throw new Error('no active case');
  const [all, registry, custody, chain, graph, plan] = await Promise.all([caseStore.listEvidence(), caseStore.listRegistry(),
    caseStore.listCustody(), caseStore.verifyCustody(), caseStore.getGraph(), caseStore.getPlan()]);

  // Numbered in the order they were sealed, so the same items always print with the same numbers.
  const chosen = all.filter((e) => choice.evidenceIds.includes(e.id)).sort((x, y) => x.sealedAt.localeCompare(y.sealedAt));
  const hide = choice.redactions ?? [];
  const red = <T extends string | undefined>(v: T) => redactText(v, hide);
  const pictures = chosen.filter((e) => e.kind === 'image' || e.kind === 'screenshot').length;
  const number = new Map(chosen.map((e, i) => [e.id, i + 1])); // rows are referred to by number, never by internal id

  const earliest = [...graph.nodes].filter((n) => n.kind !== 'channel')
    .sort((a, b) => (a.postedAt ?? a.firstSeenAt).localeCompare(b.postedAt ?? b.firstSeenAt))[0];
  const edges: PackModel['distribution']['edges'] = {};
  for (const e of graph.edges) edges[e.label] = (edges[e.label] ?? 0) + 1;

  return {
    caseCode: c.code,
    createdAt: new Date().toISOString(),
    variant: choice.variant,
    ...(choice.recipient?.trim() ? { recipient: choice.recipient.trim() } : {}),
    situations: c.triage?.situations ?? [],
    ...(choice.includeStory && c.triage?.freeText ? { story: red(c.triage.freeText) } : {}),
    evidence: chosen.map((e) => ({
      n: number.get(e.id)!, kind: e.kind, sha256: e.sha256, phash: e.phash, sealedAt: e.sealedAt, receiptAt: e.receipt?.serverTime,
      platform: e.context.platform, url: red(e.context.url), account: red(e.context.account), caption: red(e.context.caption),
      ...(choice.includeNotes && e.context.note ? { note: red(e.context.note) } : {}),
    })),
    custody: {
      ...chain,
      entries: custody.filter((x) => !x.evidenceId || number.has(x.evidenceId))
        .map((x) => ({ at: x.at, action: x.action, ...(x.evidenceId ? { n: number.get(x.evidenceId) } : {}) })),
    },
    registry: registry.filter((r) => choice.registryIds.includes(r.id) && r.includeIn.includes(choice.variant))
      .map((x) => ({ label: x.label, platform: x.platform, who: red(x.username || x.profileUrl || x.postUrl || ''), observedAt: x.observedAt })),
    distribution: {
      posts: graph.nodes.filter((n) => n.kind !== 'channel').length,
      edges,
      ...(earliest ? { earliest: { label: red(earliest.label), platform: earliest.platform, at: earliest.postedAt ?? earliest.firstSeenAt } } : {}),
    },
    signals: choice.includeSignals
      ? chosen.filter((e) => e.signals?.includeInPack).map((e) => ({ n: number.get(e.id)!, state: e.signals!.state, band: e.signals!.band, reasons: e.signals!.reasons,
        ...(e.signals!.ai ? { ai: { state: e.signals!.ai.state, band: e.signals!.ai.band, reasons: e.signals!.ai.reasons } } : {}) }))
      : [],
    legal: { firedRules: plan?.firedRules ?? [], steps: (plan?.steps ?? []).map((s) => s.titleKey), cardIds: plan?.legalCardIds ?? [] },
    ...(choice.includeGraph && graph.nodes.length ? { graph: sourceGraph(graph, hide) } : {}),
    redactions: [...redactionCounts(hide), ...(pictures ? [{ kind: 'image_preview' as const, count: pictures }] : [])],
  };
}
