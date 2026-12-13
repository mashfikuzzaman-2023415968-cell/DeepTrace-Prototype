// Exposure intelligence (CP-16): the client for `/api/exposure/*`. DeepTrace has no accounts, so an exposure case is
// opened with a random case key that only this phone knows; it is kept in the encrypted vault (`case.ext.exposure`)
// and sent as `Authorization: Bearer <key>`. Only fingerprints go to the server, never the picture.
import { api, type ApiResult } from '@/core/api';
import type { EvidenceItem } from '@/core/contracts';
import { caseStore } from '@/core/store';

/** What this phone remembers about its exposure case (inside the encrypted vault). */
export interface ExposureLink { caseId: string; key: string; code: string; demo: boolean }

export type Review = 'PENDING_REVIEW' | 'ACCEPTED' | 'REJECTED' | 'UNCERTAIN';
export type Availability = 'ACCESSIBLE' | 'NOT_FOUND' | 'REMOVAL_CONFIRMED' | 'LOGIN_REQUIRED' | 'ACCESS_RESTRICTED' | 'UNREACHABLE'
  | 'REAPPEARED' | 'UNKNOWN';
export type Method = 'sha256' | 'phash' | 'embedding' | 'forward_only' | 'survivor_reported';
export type ReportStatus = 'none' | 'prepared' | 'sent' | 'response_received';

/** One place a copy was seen (a candidate until the person accepts it). */
export interface Occurrence {
  id: string; source_id: string; source_name: string; platform: string; canonical_url: string; title: string | null;
  container_ref: string | null; source_reported_published_at: string | null; first_observed_at: string; last_observed_at: string;
  last_checked_at: string | null; match_method: Method; sha256_match: boolean; phash_distance: number | null;
  embedding_similarity: number | null; match_explanation: string; review_status: Review; availability_status: Availability;
  family_id: string | null; forwarded_from_url: string | null; report_status: ReportStatus; simulated: boolean;
  earliest_observed: boolean; earliest_tie: boolean;
}
export interface OccurrenceDetail extends Occurrence {
  source: { id: string; name: string; label: string; access_mode: string; authorization_status: string; simulated: boolean };
  status_history: { checked_at: string; availability_status: Availability; http_status: number | null; verification_method: string; error_code: string | null }[];
  reviews: { from_status: string; to_status: string; reviewed_at: string; reason: string | null }[];
  relationships: { type: string; basis: string }[];
}

export interface SourceScan {
  source_id: string; name: string; simulated: boolean; platform: string; status: string; phase: string | null;
  items_enumerated: number; items_inspected: number; exact_matches: number; phash_candidates: number; embedding_candidates: number;
  duplicates_suppressed: number; items_skipped: number; skipped_reasons: Record<string, number>; failure_code: string | null;
}
export interface Scan {
  id: string; status: string; created_at: string; completed_at: string | null; items_examined: number; exact_match_count: number;
  phash_candidate_count: number; embedding_candidate_count: number; skipped_count: number;
  sources_denied: { source_id: string; reason: string }[]; sources: SourceScan[];
}
/** Statuses after which a scan no longer changes. */
export const DONE = ['COMPLETED', 'PARTIALLY_COMPLETED', 'FAILED', 'CANCELLED'];

export interface Coverage {
  id: string; name: string; platform: string; label: string; simulated: boolean; scannable: boolean; denial_reason: string | null;
  limitation: string; scope_description: string; authorization_basis: string | null; methods: string[];
  last_successful_scan: string | null; last_failed_scan: string | null;
}

export interface Analytics {
  window: { from: string | null; to: string };
  occurrences: { accepted: number; pending_review: number; uncertain: number; rejected: number };
  distinct_sources: { value: number };
  match_methods: Record<Method, number> & { denominator: number };
  availability: Partial<Record<Availability, number>> & { denominator: number };
  still_accessible_share: { numerator: number; denominator: number; value: number | null };
  reported: { prepared: number; sent: number; denominator: number };
  reappeared_events: number; recurrence_events: number; last_successful_scan: string | null; active_monitoring_sources: number;
  epi: { value_hours: number | null; included: number; excluded: number };
}
export interface Flag { occurrence_id: string; label: string; simulated: boolean; flag: string; next: string }
export interface Monitoring {
  state: 'off' | 'active' | 'paused' | 'expired'; mode: string; scheduler_running: boolean; selected_source_ids: string[];
  end_at?: string; last_run_at?: string | null; check_due?: boolean; due_at?: string | null; notification_text: string;
}
export interface Overview {
  case: { id: string; code: string; demo: boolean; minor: boolean; fingerprints: { algorithm: string; preview: string }[]; storage: string };
  analytics: Analytics; flags: Flag[]; monitoring: Monitoring;
}

export interface GraphNode extends Partial<Occurrence> { id: string; type?: string; label?: string; source_name?: string }
export interface GraphEdge { id: string; source: string; target: string; type: string; basis: string }
export interface Graph { nodes: GraphNode[]; edges: GraphEdge[]; families: { id: string; label: string }[]; earliest_rule: string }

export interface TimelineEvent { id: string; occurrence_id: string | null; event_type: string; event_timestamp: string; event_metadata: Record<string, unknown> }
export interface Timeline {
  events: TimelineEvent[]; next_before: string | null;
  occurrences: Record<string, { label: string; source_name: string; simulated: boolean; source_reported_published_at: string | null; first_observed_at: string; last_checked_at: string | null }>;
}

const auth = (l: ExposureLink) => ({ authorization: `Bearer ${l.key}` });
const P = '/exposure';

/** The exposure case this phone has opened, if any. */
export const loadLink = () => caseStore.getExt<ExposureLink>('exposure');
/** Remembers (or forgets) the exposure case in the vault. */
export const saveLink = (l: ExposureLink | null) => caseStore.setExt('exposure', l);

/** Opens the fictional demo case DEMO-UTEI-001 (rebuilt from scratch each time). */
export async function openDemo(): Promise<ExposureLink | null> {
  const r = await api.post<{ case_id: string; code: string; case_key: string }>(`${P}/demo/seed`, {});
  if (!r.ok) return null;
  const link = { caseId: r.data.case_id, key: r.data.case_key, code: r.data.code, demo: true };
  await saveLink(link);
  return link;
}

/** Opens an exposure case from a sealed picture's fingerprints (never the picture). */
export async function openFor(item: EvidenceItem): Promise<ExposureLink | null> {
  if (!item.phash) return null;
  const r = await api.post<{ case_id: string; code: string; case_key: string }>(`${P}/cases`, {
    phash: item.phash, ...(item.sha256 ? { sha256: item.sha256 } : {}), ...(item.embedding?.length ? { embedding: item.embedding } : {}),
  });
  if (!r.ok) return null;
  const link = { caseId: r.data.case_id, key: r.data.case_key, code: r.data.code, demo: false };
  await saveLink(link);
  return link;
}

/** Every call of an opened case: the same paths as the API, with the key attached. */
export function client(l: ExposureLink) {
  const h = auth(l);
  const c = `${P}/cases/${l.caseId}`;
  const get = <T>(p: string) => api.get<T>(p, h);
  const post = <T>(p: string, body: unknown = {}) => api.post<T>(p, body, h);
  return {
    overview: () => get<Overview>(`${c}/overview`),
    coverage: () => get<Coverage[]>(`${c}/coverage`),
    scans: () => get<Scan[]>(`${c}/scans?limit=5`),
    startScan: (ids: string[]) => post<Scan>(`${c}/scans`, { source_ids: ids }),
    scan: (id: string) => get<Scan>(`${P}/scans/${id}`),
    cancel: (id: string) => post<Scan>(`${P}/scans/${id}/cancel`),
    candidates: (status: string) => get<{ total: number; items: Occurrence[] }>(`${c}/candidates?status=${status}&limit=100`),
    review: (id: string, action: 'accept' | 'reject' | 'mark-uncertain') => post<Occurrence>(`${P}/candidates/${id}/${action}`),
    occurrence: (id: string) => get<OccurrenceDetail>(`${P}/occurrences/${id}`),
    check: (id: string) => post<{ availability_status: Availability }>(`${P}/occurrences/${id}/check`),
    report: (id: string, status: Exclude<ReportStatus, 'none'>) => post<Occurrence>(`${P}/occurrences/${id}/report-status`, { status }),
    links: (urls: string[]) => post<Occurrence[]>(`${c}/links`, { urls }),
    graph: (q = '') => get<Graph>(`${c}/graph${q}`),
    timeline: () => get<Timeline>(`${c}/timeline?limit=100`),
    monitoring: () => get<Monitoring>(`${c}/monitoring`),
    enableMonitoring: (ids: string[], days: number) => post<Monitoring>(`${c}/monitoring/enable`, { source_ids: ids, days, consent: true }),
    setMonitoring: (a: 'pause' | 'resume' | 'stop') => post<Monitoring>(`${c}/monitoring/${a}`),
    runNow: () => post<Scan>(`${c}/monitoring/run-now`),
    publishRepost: () => post<unknown>(`${P}/demo/publish-repost`),
    resetDemo: () => post<unknown>(`${P}/demo/reset`, { confirm: 'RESET-DEMO' }),
  };
}
export type Client = ReturnType<typeof client>;

/** The server's error code (`detail.code` or `detail`) of a failed call, for a translated message. */
export function errorCode(r: ApiResult<unknown>): string {
  if (r.ok) return '';
  const d = (r.data as { detail?: unknown } | undefined)?.detail;
  if (typeof d === 'string') return d;
  if (d && typeof d === 'object' && 'code' in d) return String((d as { code: unknown }).code);
  return r.error === 'http' ? String(r.status ?? 'http') : r.error;
}

/** True once the case is gone or the key no longer opens it (deleted, or the demo was reset). */
export const lost = (r: ApiResult<unknown>) => !r.ok && (r.status === 401 || r.status === 404);
