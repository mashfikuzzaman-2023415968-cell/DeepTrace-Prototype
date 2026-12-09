// The partner's side (FR-8.4, 10.2; proposal 10.6): the inbox, one hand-over by its link, the acknowledgement,
// "Pack not usable" and a content-free outcome row. Partner pages need no PIN and read nothing from this browser's
// vault: everything comes from the referral API.
import { api, type ApiResult } from '@/core/api';
import type { Handover, OutcomeRow, PackSummary } from '@/core/contracts';
import type { BadgeTone } from '@/core/ui';
import type { Recipient } from './handover';

/** Where a hand-over stands, as the partner sees it. */
export type PartnerStatus = 'waiting' | 'acknowledged' | 'not_usable' | 'expired';

/** One line of the partner inbox (no summary body). */
export interface InboxItem {
  id: string; token: string; caseCode: string; recipient: Recipient; createdAt: string; expiresAt: string; status: PartnerStatus;
}

/** One hand-over opened by its link: the summary and nothing else of the case. */
export interface PartnerHandover {
  id: string; caseCode: string; recipient: Recipient; summary: PackSummary; createdAt: string; expiresAt: string;
  status: Exclude<PartnerStatus, 'expired'>; ack?: NonNullable<Handover['ack']>;
}

/** The badge tone of each partner status. */
export const STATUS_TONE: Record<PartnerStatus, BadgeTone> = { waiting: 'info', acknowledged: 'success', not_usable: 'warn', expired: 'neutral' };

/** Why a partner call failed: expired (410), gone (404: never made, or withdrawn), already answered (409), or else. */
export type PartnerFail = 'expired' | 'gone' | 'answered' | 'offline';
/** A partner call's answer. */
export type PartnerResult<T> = { ok: true; data: T } | { ok: false; reason: PartnerFail };

/** Reasons a partner can give for "Pack not usable". */
export const NOT_USABLE_REASONS = ['missing_information', 'unreadable', 'wrong_office', 'other'] as const;
/** One of the reasons. */
export type NotUsableReason = (typeof NOT_USABLE_REASONS)[number];
/** The five outcomes of an outcome row (FR-10.2). */
export const OUTCOMES: OutcomeRow['outcome'][] = ['removed', 'complaint_registered', 'referred', 'closed_by_survivor', 'no_response'];
/** The longest "first name or role" the server accepts. */
export const MAX_BY = 40;
/** The longest note the server accepts. */
export const MAX_NOTE = 500;

function fail(status?: number): PartnerFail {
  return status === 410 ? 'expired' : status === 404 ? 'gone' : status === 409 ? 'answered' : 'offline';
}

/** Runs one API call. core/api throws (before sending) for a body with image data or over 64 KB: that is a failure
 *  too, never a stuck button. */
async function call<T>(send: () => Promise<ApiResult<T>>): Promise<PartnerResult<T>> {
  let r: ApiResult<T>;
  try {
    r = await send();
  } catch {
    return { ok: false, reason: 'offline' };
  }
  return r.ok ? { ok: true, data: r.data } : { ok: false, reason: fail(r.status) };
}

/** `GET /api/referral/partner/inbox`. */
export function inbox(): Promise<PartnerResult<InboxItem[]>> {
  return call(() => api.get<InboxItem[]>('/referral/partner/inbox'));
}

/** `GET /api/referral/partner/handovers/by-token/{token}`. */
export function byToken(token: string): Promise<PartnerResult<PartnerHandover>> {
  return call(() => api.get<PartnerHandover>(`/referral/partner/handovers/by-token/${encodeURIComponent(token)}`));
}

/** `POST …/{id}/ack {by, note}` (the server trims both): by is a first name or role only. A second answer is 409 ("answered"). */
export function acknowledge(id: string, by: string, note: string): Promise<PartnerResult<{ ack: NonNullable<Handover['ack']> }>> {
  return call(() => api.post(`/referral/partner/handovers/${encodeURIComponent(id)}/ack`, { by, note }));
}

/** `POST …/{id}/not-usable {reason}` (proposal 10.6). */
export function notUsable(id: string, reason: NotUsableReason): Promise<PartnerResult<{ status: 'not_usable' }>> {
  return call(() => api.post(`/referral/partner/handovers/${encodeURIComponent(id)}/not-usable`, { reason }));
}

/** `POST /api/referral/outcomes` with one content-free row. */
export function recordOutcome(row: OutcomeRow): Promise<PartnerResult<OutcomeRow>> {
  return call(() => api.post<OutcomeRow>('/referral/outcomes', row));
}

/** The fictional institution code of a recipient, as in the seeded outcome rows (apps/api core/outcomes.py). */
export function institutionFor(r: Recipient): string {
  return { pcsw: 'demo-police-desk', nlaso: 'demo-legal-aid', university_committee: 'demo-university', ngo: 'demo-ngo' }[r];
}

/** The ISO week of a date's local day, as "2026-W50" (weeks start on Monday; week 1 holds the year's first
 *  Thursday). Local, so a Monday morning in Dhaka (UTC+6) is not counted in the week before. */
export function isoWeek(d: Date): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); // the Thursday of this week decides the year
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((t.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** A link from a summary, shown as a link only when it is a web link (anything else stays plain text). */
export function webLink(url?: string): string | undefined {
  return url && /^https?:\/\//i.test(url) ? url : undefined;
}
