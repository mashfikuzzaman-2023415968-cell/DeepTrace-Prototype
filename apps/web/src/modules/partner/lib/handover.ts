// The survivor's side of a hand-over (FR-8.3, 8.4; proposal 10.5): build the summary the person sees on the consent
// screen, send exactly that, poll for the partner's acknowledgement, and withdraw. Only the summary ever leaves the
// phone (core buildPackSummary: hashes, links, labels and rule ids; never pixels, never the PIN). Shared data goes
// through caseStore; what core has no field for (a withdrawn hand-over) lives in case.ext.partner.
import { api } from '@/core/api';
import type { Handover, PackSummary, PackVariant } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { buildPackSummary, caseStore, type Redaction } from '@/core/store';

/** Who can receive a hand-over. All fictional in the demo. */
export type Recipient = Handover['recipient'];
/** The four recipients, in the order the consent screen shows them. */
export const RECIPIENTS: Recipient[] = ['pcsw', 'nlaso', 'university_committee', 'ngo'];
/** How long the link may open, in hours. */
export const EXPIRY_HOURS = [24, 48, 72] as const;
/** One of the expiry choices. */
export type ExpiryHours = (typeof EXPIRY_HOURS)[number];
/** How often the phone asks whether the partner has answered: calm, not a live feed. */
export const POLL_MS = 4_000;

/** What the partner module keeps on the case: when each withdrawn hand-over was withdrawn. */
interface PartnerExt { withdrawn: Record<string, string> }

/** The lawyer pack for NLASO (legal aid); the PCSW pack for the others. */
export function variantFor(r: Recipient): PackVariant {
  return r === 'nlaso' ? 'lawyer' : 'pcsw';
}

/** The partner module's part of the active case (an empty one if nothing is stored yet). */
export async function readExt(): Promise<PartnerExt> {
  const ext = await caseStore.getExt<Partial<PartnerExt>>('partner');
  return { withdrawn: ext?.withdrawn ?? {} };
}

/**
 * The summary for this recipient: every sealed item and every registry entry the person put in this pack
 * (`includeIn`, their own choice in the registry). Signals are never included in a hand-over. Values hidden in the
 * pack's redaction review are hidden here too.
 */
export async function summaryFor(r: Recipient): Promise<PackSummary> {
  const [evidence, registry, pack] = await Promise.all([caseStore.listEvidence(), caseStore.listRegistry(),
    caseStore.getExt<{ redactions?: Redaction[] }>('pack')]);
  return buildPackSummary({
    variant: variantFor(r), evidenceIds: evidence.map((e) => e.id), registryIds: registry.map((e) => e.id), includeSignals: false,
    includeGraph: true, // the observed source graph, so a caseworker sees where it spread (CP-14)
    redactions: pack?.redactions, // what the person hid in the pack's redaction review stays hidden in a hand-over (CP-14)
  });
}

/** The counts the consent screen turns into plain words. */
interface SummaryFacts { fingerprints: number; links: number; accounts: number; rules: number; notes: number; posts: number }

/** Counts what a summary holds, so "They will receive" can say it in plain words. */
export function summaryFacts(s: PackSummary): SummaryFacts {
  return {
    fingerprints: s.evidence.filter((e) => e.sha256 || e.phash).length,
    links: s.evidence.filter((e) => e.context.url).length + s.registry.filter((r) => r.postUrl).length,
    accounts: s.registry.length,
    rules: s.firedRules.length,
    notes: s.evidence.filter((e) => e.context.caption || e.context.note).length,
    posts: s.graph?.nodes ?? 0,
  };
}

/** What Send did. */
export type SendResult = { ok: true; handover: Handover } | { ok: false; reason: 'child' | 'offline' | 'refused' };

/**
 * Sends exactly the summary the person saw: `POST /api/referral/handovers {caseCode, recipient, summary,
 * expiresInHours}`, then stores the hand-over with `caseStore.addHandover`. Nothing is sent once someone under 18 is
 * involved (the child path writes nothing).
 */
export async function send(recipient: Recipient, summary: PackSummary, expiresInHours: ExpiryHours): Promise<SendResult> {
  if (useUi.getState().under18) return { ok: false, reason: 'child' };
  const c = await caseStore.getActiveCase();
  if (!c) return { ok: false, reason: 'refused' };
  let r;
  try {
    r = await api.post<{ id: string; token: string; expiresAt: string }>('/referral/handovers', {
      caseCode: summary.caseCode, recipient, summary, expiresInHours,
    });
  } catch {
    return { ok: false, reason: 'refused' }; // core/api refused the body before sending (image data or over 64 KB)
  }
  if (!r.ok) return { ok: false, reason: r.status === 422 || r.status === 413 ? 'refused' : 'offline' };
  const handover: Handover = {
    id: r.data.id, caseId: c.id, recipient, summary, token: r.data.token, createdAt: new Date().toISOString(),
    expiresAt: r.data.expiresAt,
  };
  await caseStore.addHandover(handover);
  return { ok: true, handover };
}

/** Where a hand-over stands, as far as the phone knows. */
export type LiveStatus = 'waiting' | 'acknowledged' | 'not_usable' | 'expired' | 'withdrawn' | 'offline';

/** True when polling should stop: the answer cannot change any more. */
export function isFinal(s: LiveStatus): boolean {
  return s !== 'waiting' && s !== 'offline';
}

/**
 * Asks the server once (`GET /api/referral/handovers/{id}`). A new acknowledgement is saved with
 * `caseStore.updateHandover`, showing the partner's first name or role only. 404 means the server copy is gone.
 */
export async function checkStatus(h: Handover): Promise<{ status: LiveStatus; handover: Handover }> {
  const r = await api.get<{ status: string; ack?: Handover['ack'] }>(`/referral/handovers/${encodeURIComponent(h.id)}`);
  if (!r.ok) {
    const status: LiveStatus = r.status === 410 ? 'expired' : r.status === 404 ? 'withdrawn' : 'offline';
    return { status, handover: h };
  }
  const { status, ack } = r.data;
  if (ack && !h.ack) {
    const saved = { at: ack.at, by: ack.by, note: ack.note, simulated: true as const };
    await caseStore.updateHandover(h.id, { ack: saved });
    h = { ...h, ack: saved };
  }
  const known: LiveStatus[] = ['waiting', 'acknowledged', 'not_usable'];
  return { status: known.includes(status as LiveStatus) ? (status as LiveStatus) : 'offline', handover: h };
}

/**
 * Withdraws consent: `DELETE /api/referral/handovers/{id}` removes the server copy, and the phone notes it as
 * withdrawn. What the partner already read cannot be recalled (the screen says so). False when the server could not
 * be reached: nothing is marked then, so the person can try again.
 */
export async function withdraw(id: string): Promise<boolean> {
  const r = await api.del(`/referral/handovers/${encodeURIComponent(id)}`);
  if (!r.ok && r.status !== 404) return false; // 404: already gone (withdrawn before), which is what was asked
  const ext = await readExt();
  await caseStore.setExt('partner', { withdrawn: { ...ext.withdrawn, [id]: new Date().toISOString() } });
  return true;
}
