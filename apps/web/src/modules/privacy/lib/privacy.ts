// The privacy controls of FR-12.1 (proposal 9.6): withdraw what the server holds, and delete everything.
import { api } from '@/core/api';
import { caseStore } from '@/core/store';

/**
 * Withdraws the monitoring watchlist (the only thing the server keeps while monitoring is on): the server deletes it,
 * then monitoring is turned off here. Evidence stays. Returns false when the server could not be told; its copy then
 * ends by itself on the chosen end date, as the monitor's own Stop says.
 */
export async function withdrawWatch(): Promise<boolean> {
  const s = await caseStore.getMonitoring();
  // A network error counts as "not told": monitoring is still turned off here below.
  const told = s.watchId ? await api.del(`/monitoring/watch/${encodeURIComponent(s.watchId)}`).then((r) => r.ok, () => false) : true;
  await caseStore.setMonitoring({ caseId: s.caseId, enabled: false, sources: [], paused: false, notifications: 'off' });
  return told;
}

/** The typed confirmation for "Delete everything": DELETE (any case) or মুছুন. Nothing else, so a slip cannot wipe. */
export function isConfirmWord(s: string): boolean {
  const w = s.trim();
  return w.toUpperCase() === 'DELETE' || w === 'মুছুন';
}

/** What the privacy module keeps on the case: when each hand-over was withdrawn from here. */
interface PrivacyExt { withdrawn?: Record<string, string> }

/** The hand-overs withdrawn from this screen, by id, with the time. */
export async function withdrawnHandovers(): Promise<Record<string, string>> {
  return ((await caseStore.getExt<PrivacyExt>('privacy')) ?? {}).withdrawn ?? {};
}

/**
 * Withdraws consent for one hand-over: the server deletes its copy (`DELETE /api/referral/handovers/{id}`; 404 means
 * it is already gone, which is what was asked). What the recipient already read cannot be recalled; the screen says so.
 * False when the server could not be reached: nothing is marked, so the person can try again.
 */
export async function withdrawHandover(id: string): Promise<boolean> {
  const r = await api.del(`/referral/handovers/${encodeURIComponent(id)}`).catch(() => null);
  if (!r || (!r.ok && r.status !== 404)) return false;
  await caseStore.setExt<PrivacyExt>('privacy', { withdrawn: { ...(await withdrawnHandovers()), [id]: new Date().toISOString() } });
  return true;
}
