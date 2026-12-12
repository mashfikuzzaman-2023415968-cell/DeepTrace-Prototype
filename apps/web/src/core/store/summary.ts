/**
 * `buildPackSummary` (spec 4.2, contracts.ts `PackSummary`): what a partner may ever receive. No pixels, no
 * `blobId`, no PIN. Every object is built field by field from an allow-list, never by spreading a stored item, so
 * nothing that was not chosen on purpose can leave the phone with a pack or a hand-over.
 * First used by the evidence pack (p3-taeen) and the hand-over (p3-sara).
 */
import type { DistEdge, DistNode, EvidenceContext, EvidenceItem, PackGraph, PackSummary, PackVariant, RegistryEntry } from '../contracts';
import { caseStore } from './caseStore';
import { type Redaction, redactionCounts, redactText } from './redact';

/** The fields of a stored context that a pack may carry (contracts.ts `EvidenceContext`). */
const CONTEXT_KEYS: (keyof EvidenceContext)[] = ['url', 'platform', 'account', 'firstSeenAt', 'caption', 'note'];

/** A copy of a context with only its known, set fields. */
function context(c: EvidenceContext, hide: Redaction[]): EvidenceContext {
  // platform and firstSeenAt are fixed values, never free text, so they are never redacted
  const text = (k: keyof EvidenceContext) => (k === 'platform' || k === 'firstSeenAt' ? c[k] : redactText(c[k], hide));
  return Object.fromEntries(CONTEXT_KEYS.filter((k) => c[k] !== undefined).map((k) => [k, text(k)])) as EvidenceContext;
}

/** One evidence line: fingerprints, seal time and context. No other field exists on this object. */
function evidenceLine(e: EvidenceItem, hide: Redaction[]): PackSummary['evidence'][number] {
  return {
    ...(e.sha256 ? { sha256: e.sha256 } : {}),
    ...(e.phash ? { phash: e.phash } : {}),
    sealedAt: e.sealedAt,
    context: context(e.context, hide),
  };
}

/** One registry line: its single label, the platform and the public names that were recorded. */
function registryLine(r: RegistryEntry, hide: Redaction[]): PackSummary['registry'][number] {
  return {
    label: r.label,
    platform: r.platform,
    ...(r.username ? { username: redactText(r.username, hide) } : {}),
    ...(r.postUrl ? { postUrl: redactText(r.postUrl, hide) } : {}),
  };
}

/**
 * The observed source graph as plain data (CP-14, application step 6): every post and channel numbered by when it was
 * observed (P1 first; ties by id, so the numbers never change between prints), every relationship between two
 * numbered posts, and the earliest observed post marked. Labels and URLs are redacted; no internal id leaves.
 */
export function sourceGraph(g: { nodes: DistNode[]; edges: DistEdge[] }, hide: Redaction[] = []): PackGraph {
  const at = (n: DistNode) => n.postedAt ?? n.firstSeenAt;
  const nodes = [...g.nodes].sort((a, b) => at(a).localeCompare(at(b)) || a.id.localeCompare(b.id));
  const number = new Map(nodes.map((n, i) => [n.id, i + 1]));
  const first = nodes.find((n) => n.kind !== 'channel'); // a channel is a place, not an upload
  const links = g.edges.filter((e) => number.has(e.from) && number.has(e.to)).map((e) => ({
    source: number.get(e.from)!, target: number.get(e.to)!, label: e.label, ...(e.hamming !== undefined ? { hamming: e.hamming } : {}),
  }));
  return {
    nodes: nodes.length,
    edges: links.length,
    ...(first?.url ? { earliestObservedUrl: redactText(first.url, hide) } : {}),
    posts: nodes.map((n) => ({
      n: number.get(n.id)!, kind: n.kind, platform: n.platform, label: redactText(n.label, hide),
      ...(n.url ? { url: redactText(n.url, hide) } : {}), at: at(n), earliest: n === first,
    })),
    links,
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
 * `redactions` (CP-14): values the person chose to hide in the redaction review; they are replaced in every text field
 * and only their counts travel. `includeGraph` (CP-14) adds the observed source graph when the case has one. Throws `LockedError` while locked, and when there is no active case.
 */
export async function buildPackSummary(o: {
  variant: PackVariant; evidenceIds: string[]; registryIds: string[]; includeSignals: boolean; redactions?: Redaction[];
  includeGraph?: boolean;
}): Promise<PackSummary> {
  const hide = o.redactions ?? [];
  const c = await caseStore.getActiveCase();
  if (!c) throw new Error('no active case');
  const [evidence, registry, plan, graph] = await Promise.all([caseStore.listEvidence(), caseStore.listRegistry(), caseStore.getPlan(),
    o.includeGraph ? caseStore.getGraph() : null]);
  const chosen = pick(evidence, o.evidenceIds); // only the active case's items: an id of another case resolves to nothing
  return {
    caseCode: c.code,
    situations: [...(c.triage?.situations ?? [])],
    firedRules: [...(plan?.firedRules ?? [])],
    evidence: chosen.map((e) => evidenceLine(e, hide)),
    registry: pick(registry, o.registryIds).filter((r) => r.includeIn.includes(o.variant)).map((r) => registryLine(r, hide)),
    signalsIncluded: o.includeSignals && chosen.some((e) => e.signals?.includeInPack === true),
    ...(hide.length ? { redactions: redactionCounts(hide) } : {}),
    ...(graph?.nodes.length ? { graph: sourceGraph(graph, hide) } : {}),
  };
}
