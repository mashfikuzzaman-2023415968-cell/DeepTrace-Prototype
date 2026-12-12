// "Was it taken down?": re-opens each reported post link through the live tracing check (api/trace) and turns its
// answer into one of four plain results. Only a page that is gone (404/410, or Telegram's "Post not found") is marked
// removed by itself; a page that is still up without the picture waits for the person to confirm.
import { api } from '@/core/api';
import type { EvidenceItem, RegistryEntry, ReportState } from '@/core/contracts';

export type Removal = 'gone' | 'picture_gone' | 'still_up' | 'cannot_check';

const REPORTED: ReportState[] = ['submitted', 'acknowledged', 'no_response', 'refused'];
const NO_PICTURE = '0000000000000000'; // shortcut: a page checked without a fingerprint can only be "up" or "gone"

/** True for an entry with a post link that was reported and is not yet marked removed. */
export const due = (e: RegistryEntry) => !!e.postUrl && !!e.reportStatus && REPORTED.includes(e.reportStatus.state);

/** The fingerprint to look for: the entry's own sealed picture, else any sealed picture of the case. */
export function fingerprintFor(e: RegistryEntry, evidence: EvidenceItem[]): string | undefined {
  return (evidence.find((x) => e.evidenceIds.includes(x.id) && x.phash) ?? evidence.find((x) => x.phash))?.phash;
}

/** The tracing answer as a removal result. */
export function verdict(status: string, hadPicture: boolean): Removal {
  if (status === 'gone') return 'gone';
  if (status === 'likely_same' || status === 'possibly_edited') return 'still_up';
  if (status === 'no_match' || status === 'no_picture') return hadPicture ? 'picture_gone' : 'still_up';
  return 'cannot_check'; // login wall, outage, refused link: never guessed
}

/** Checks one entry's post link now. */
export async function recheck(e: RegistryEntry, phash: string | undefined): Promise<Removal> {
  const r = await api.post<{ status: string }>('/trace/check', { url: e.postUrl, phash: phash ?? NO_PICTURE });
  return r.ok ? verdict(r.data.status, !!phash) : 'cannot_check';
}

/** The entry marked removed today (the date is the record of when DeepTrace saw it gone). */
export const markRemoved = (e: RegistryEntry, now = new Date()): RegistryEntry =>
  ({ ...e, reportStatus: { ...e.reportStatus!, state: 'removed', updatedAt: now.toISOString(), simulated: false } }); // seen live, not simulated
