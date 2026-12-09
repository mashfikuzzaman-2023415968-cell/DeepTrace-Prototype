// Survivor-controlled monitoring (proposal 6.7, FR-15.1 to 15.5): the logic, without React.
// Off by default. Only pHashes go to the server. A potential match is added to the case only on the survivor's tap
// (rule R16), and stopping deletes the server's watchlist but never any sealed evidence.
import { api } from '@/core/api';
import type { DistNode, LinkWatchResult, MonitoringAlert, MonitoringSettings, Platform, RegistryEntry } from '@/core/contracts';
import { bus } from '@/core/events';
import { hamming, HAMMING_POSSIBLE } from '@/core/hash';
import { getModuleApi } from '@/core/module';
import { caseStore } from '@/core/store';

/** The three modes of proposal 6.7. Manual is the default. */
export type Mode = 'manual' | 'opt_in' | 'evidence_only';
/** What the survivor chose in the opt-in sheet. */
export type Source = MonitoringSettings['sources'][number];
export interface WatchChoice { sources: Source[]; days: 7 | 30 | 90; notifications: MonitoringSettings['notifications'] }
/** What `case.ext.monitor` holds: only the Evidence-only choice (the rest is in the monitoring table). */
interface MonitorExt { mode?: 'evidence_only' }

const HEX16 = /^[0-9a-f]{16}$/;
const DAY_MS = 86_400_000;

/** Settings back to the defaults of 6.7: everything off. */
const off = (caseId: string): MonitoringSettings => ({ caseId, enabled: false, sources: [], paused: false, notifications: 'off' });

/** The current mode: opt-in when monitoring is on, otherwise Evidence only if chosen, otherwise Manual. */
export async function getMode(): Promise<Mode> {
  if ((await caseStore.getMonitoring()).enabled) return 'opt_in';
  return (await caseStore.getExt<MonitorExt>('monitor'))?.mode === 'evidence_only' ? 'evidence_only' : 'manual';
}

/** Chooses Manual or Evidence only. Both turn monitoring off first (stop() keeps every sealed item). */
export async function setQuietMode(mode: Exclude<Mode, 'opt_in'>): Promise<void> {
  if ((await caseStore.getMonitoring()).enabled) await stop();
  await caseStore.setExt<MonitorExt>('monitor', mode === 'evidence_only' ? { mode } : {});
}

/** The unique pHashes of this case's sealed items: the only thing about the pictures the server ever sees. */
async function casePhashes(): Promise<string[]> {
  const items = await caseStore.listEvidence();
  return [...new Set(items.map((e) => e.phash).filter((p): p is string => !!p && HEX16.test(p)))];
}

/** Opts in. Fails closed: if the server cannot be reached, nothing is saved and monitoring stays off. */
export async function startWatch(choice: WatchChoice): Promise<boolean> {
  const current = await caseStore.getMonitoring();
  const phashes = await casePhashes();
  const until = new Date(Date.now() + choice.days * DAY_MS).toISOString();
  let watchId: string | undefined;
  if (phashes.length) {
    const r = await api.post<{ watchId: string }>('/monitoring/watch', { phashes, sources: choice.sources, until });
    if (!r.ok) return false;
    watchId = r.data.watchId;
  }
  // With no sealed picture there is nothing to match, so no watchlist is created at all; link watch still works.
  await caseStore.setExt<MonitorExt>('monitor', {});
  await caseStore.setMonitoring({ caseId: current.caseId, enabled: true, sources: choice.sources, until, paused: false, notifications: choice.notifications, watchId });
  return true;
}

/** Pause or resume. Nothing is fetched while paused; the server keeps the watchlist until stop or the end date. */
export async function setPaused(paused: boolean): Promise<void> {
  const s = await caseStore.getMonitoring();
  if (s.enabled) await caseStore.setMonitoring({ ...s, paused });
}

/**
 * Stops monitoring and deletes the server's watchlist (proposal 14.3). Writes only the monitoring settings: evidence,
 * custody, registry and map stay exactly as they were (FR-15.2). Returns false when the server could not be told,
 * in which case its copy still ends by itself on the chosen end date.
 */
export async function stop(): Promise<boolean> {
  const s = await caseStore.getMonitoring();
  const told = s.watchId ? (await api.del(`/monitoring/watch/${encodeURIComponent(s.watchId)}`)).ok : true;
  await caseStore.setMonitoring(off(s.caseId));
  return told;
}

/** URLs already in this case (evidence and map), so a known post never comes back as "new". */
async function knownUrls(): Promise<Set<string>> {
  const [items, graph] = await Promise.all([caseStore.listEvidence(), caseStore.getGraph()]);
  return new Set([...items.map((e) => e.context.url), ...graph.nodes.map((n) => n.url)].filter((u): u is string => !!u));
}

/**
 * Asks the simulated feed for potential matches and stores the new ones as `pending_review`. Returns how many are
 * new (for the content-free notice). Does nothing while off or paused. An ended watch turns monitoring off.
 */
export async function fetchAlerts(): Promise<number> {
  const s = await caseStore.getMonitoring();
  if (!s.enabled || s.paused || !s.watchId || !s.sources.includes('simulated_public_feed')) return 0;
  const r = await api.get<Omit<MonitoringAlert, 'caseId' | 'status'>[]>(`/monitoring/alerts?watchId=${encodeURIComponent(s.watchId)}`);
  if (!r.ok) {
    if (r.status === 404) await caseStore.setMonitoring(off(s.caseId)); // the chosen period is over
    return 0;
  }
  const [have, known] = await Promise.all([caseStore.listAlerts(), knownUrls()]);
  const seen = new Set(have.map((a) => a.id));
  const fresh = r.data.filter((a) => !seen.has(a.id) && !known.has(a.url) && HEX16.test(a.phash));
  await Promise.all(fresh.map((a) => caseStore.upsertAlert({ ...a, caseId: s.caseId, status: 'pending_review', simulated: true })));
  return fresh.length;
}

/** The platform of a public URL, from its host. */
function platformOf(url: string): Platform {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return 'other'; }
  if (host === 't.me' || host.endsWith('telegram.org')) return 'telegram';
  if (host.endsWith('facebook.com') || host === 'fb.com') return 'facebook';
  if (host.endsWith('instagram.com')) return 'instagram';
  if (host.endsWith('tiktok.com')) return 'tiktok';
  if (host === 'x.com' || host.endsWith('twitter.com')) return 'x';
  return 'website';
}

/** A short map label: the URL without its scheme and host prefix noise. */
const labelOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '');

/**
 * The map node a Matching copy edge starts from (spec 5.3): the earliest-seen node whose sealed item is within
 * `HAMMING_POSSIBLE` of the match. None when the case has no map yet.
 */
async function anchorFor(phash: string): Promise<{ node: DistNode; distance: number } | null> {
  const [items, graph] = await Promise.all([caseStore.listEvidence(), caseStore.getGraph()]);
  const byId = new Map(items.map((e) => [e.id, e]));
  const near = graph.nodes
    .map((node) => {
      const p = node.evidenceId ? byId.get(node.evidenceId)?.phash : undefined;
      return p ? { node, distance: hamming(p, phash) } : null;
    })
    .filter((x): x is { node: DistNode; distance: number } => !!x && x.distance <= HAMMING_POSSIBLE)
    .sort((a, b) => a.node.firstSeenAt.localeCompare(b.node.firstSeenAt));
  return near[0] ?? null;
}

/** Thrown when an alert cannot be reviewed (unknown, or already decided). The page then shows nothing new. */
class AlertNotPending extends Error {}

async function pending(alertId: string): Promise<MonitoringAlert> {
  const a = (await caseStore.listAlerts()).find((x) => x.id === alertId);
  if (!a || a.status !== 'pending_review') throw new AlertNotPending(alertId);
  return a;
}

/** The registry module's read-only api, as far as approve uses it. */
type RegistryApi = { validateEntry(e: Omit<RegistryEntry, 'id' | 'caseId'>): string[] };

/** Thrown when the registry refuses the entry a match would create; nothing has been written. */
export class RegistryRejected extends Error {
  readonly errors: string[];
  constructor(errors: string[]) {
    super(`registry refused the entry: ${errors.join(', ')}`);
    this.errors = errors;
  }
}

/**
 * "Add to my case" (rule R16), only ever called from the survivor's tap. First the registry checks the entry (throws
 * `RegistryRejected`, writing nothing, if it refuses). Then it writes, in this order:
 * the alert as approved (so the plan rebuilt by `evidence:sealed` no longer asks for a review), a link-only evidence
 * item (no picture), a registry entry labelled Observed, a map node and a Matching copy edge, and custody
 * `match_approved`. Then announces `alert:approved`. Returns the new evidence id.
 */
export async function approve(alertId: string): Promise<string> {
  const a = await pending(alertId);
  const platform = platformOf(a.url);
  // The registry's own guard runs before anything is written: if it refuses the entry, none of the five items is
  // written and the alert stays pending (all or nothing).
  const draft: Omit<RegistryEntry, 'id' | 'caseId'> = { postUrl: a.url, platform, observedAt: a.foundAt, incident: 'distribution', label: 'observed', evidenceIds: [], includeIn: ['pcsw'] };
  const errors = getModuleApi<RegistryApi>('registry')?.validateEntry(draft) ?? [];
  if (errors.length > 0) throw new RegistryRejected(errors);
  await caseStore.upsertAlert({ ...a, status: 'approved' });
  const ev = await caseStore.addEvidence({
    kind: 'link', phash: a.phash, nsfw: 'not_run', source: 'monitoring',
    context: { url: a.url, platform, firstSeenAt: a.foundAt },
  });
  const reg = await caseStore.upsertRegistry({ ...draft, evidenceIds: [ev.id] });
  const anchor = await anchorFor(a.phash);
  const node: DistNode = {
    id: crypto.randomUUID(), caseId: a.caseId, kind: 'post', platform, label: labelOf(a.url), url: a.url,
    firstSeenAt: a.foundAt, evidenceId: ev.id, registryId: reg.id, simulated: true,
  };
  await caseStore.upsertNodes([node]);
  if (anchor) {
    await caseStore.upsertEdges([{ id: crypto.randomUUID(), caseId: a.caseId, from: anchor.node.id, to: node.id, label: 'matching_copy', hamming: anchor.distance }]);
  }
  await caseStore.appendCustody({ evidenceId: ev.id, action: 'match_approved', detail: `monitoring alert ${a.id} (${a.similarity}, simulated)` });
  bus.emit('alert:approved', { alertId: a.id, evidenceId: ev.id });
  return ev.id;
}

/** "Not mine": the alert is marked dismissed and nothing else is written. */
export async function dismiss(alertId: string): Promise<void> {
  const a = await pending(alertId);
  await caseStore.upsertAlert({ ...a, status: 'dismissed' });
}

/** Live, removed or unknown for every URL in the case (status only; nothing is downloaded). */
export async function checkLinks(): Promise<LinkWatchResult[] | null> {
  const urls = [...await knownUrls()].slice(0, 50); // the API's limit
  if (!urls.length) return [];
  const r = await api.post<LinkWatchResult[]>('/monitoring/linkwatch', { urls });
  return r.ok ? r.data : null;
}
