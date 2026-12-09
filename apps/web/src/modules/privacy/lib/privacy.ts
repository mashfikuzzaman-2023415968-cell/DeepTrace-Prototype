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
  const told = s.watchId ? (await api.del(`/monitoring/watch/${encodeURIComponent(s.watchId)}`)).ok : true;
  await caseStore.setMonitoring({ caseId: s.caseId, enabled: false, sources: [], paused: false, notifications: 'off' });
  return told;
}

/** The typed confirmation for "Delete everything": DELETE (any case) or মুছুন. Nothing else, so a slip cannot wipe. */
export function isConfirmWord(s: string): boolean {
  const w = s.trim();
  return w.toUpperCase() === 'DELETE' || w === 'মুছুন';
}

/** Deletes every table of this phone's vault and the tab's storage, and locks (caseStore.wipeAll). */
export function deleteEverything(): Promise<void> {
  return caseStore.wipeAll();
}
