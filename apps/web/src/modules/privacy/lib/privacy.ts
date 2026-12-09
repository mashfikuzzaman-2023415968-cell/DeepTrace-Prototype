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

// Hand-over withdrawals live in the partner module's record (`case.ext.partner.withdrawn`, id → time), so this screen
// and the hand-over card agree. Read and written through core's caseStore; other fields of that record are kept.
interface PartnerExt { withdrawn?: Record<string, string> }

/** The withdrawn hand-overs, by id, with the time. */
export async function withdrawnHandovers(): Promise<Record<string, string>> {
  return (await caseStore.getExt<PartnerExt>('partner'))?.withdrawn ?? {};
}

/**
 * Withdraws consent for one hand-over: the server deletes its copy (`DELETE /api/referral/handovers/{id}`; 404 means
 * it is already gone, which is what was asked). What the recipient already read cannot be recalled; the screen says so.
 * Returns the recorded time, or null when the server could not be reached: nothing is marked, so it can be tried again.
 */
export async function withdrawHandover(id: string): Promise<string | null> {
  const r = await api.del(`/referral/handovers/${encodeURIComponent(id)}`).catch(() => null);
  if (!r || (!r.ok && r.status !== 404)) return null;
  const ext = (await caseStore.getExt<PartnerExt>('partner')) ?? {};
  const at = new Date().toISOString();
  await caseStore.setExt<PartnerExt>('partner', { ...ext, withdrawn: { ...ext.withdrawn, [id]: at } });
  return at;
}
