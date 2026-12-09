// The registry's guard (FR-14.1, 14.2, 14.5; spec 8.2). Exported as `registry.api.validateEntry` so any module that
// writes an entry checks the same rules. Unknown fields are refused: that is what keeps free-text notes about a person out.
import type { IncidentType, PackVariant, Platform, RegistryEntry, RegistryLabel } from '@/core/contracts';

/** What a form or another module hands in: an entry without the ids the store assigns. */
export type EntryDraft = Omit<RegistryEntry, 'id' | 'caseId'> & { id?: string };
/** Why an entry is refused; each maps to an `edit.error.<key>` string. */
export type EntryError = 'identity' | 'url' | 'label' | 'authority' | 'platform' | 'incident' | 'time' | 'pack' | 'extra';

export const LABELS: RegistryLabel[] = ['observed', 'survivor_reported', 'reported', 'officially_verified'];
export const INCIDENTS: IncidentType[] = ['threat', 'manipulated_image', 'distribution', 'money_demand'];
export const PLATFORMS: Platform[] = ['facebook', 'telegram', 'whatsapp', 'imo', 'instagram', 'tiktok', 'x', 'website', 'other'];
/** The two packs an entry can go into. */
export const PACKS: PackVariant[] = ['pcsw', 'lawyer'];
const KEYS = new Set(['id', 'caseId', 'username', 'profileUrl', 'postUrl', 'platform', 'observedAt', 'incident', 'label',
  'labelEvidence', 'evidenceIds', 'reportStatus', 'includeIn']);

const isWebUrl = (s: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(s).protocol);
  } catch {
    return false;
  }
};

/** Every rule an entry breaks; an empty list means it may be saved. */
export function validateEntry(e: Partial<EntryDraft> & Record<string, unknown>): EntryError[] {
  const errors: EntryError[] = [];
  const filled = (s?: string) => !!s && s.trim() !== '';
  if (Object.keys(e).some((k) => !KEYS.has(k))) errors.push('extra');
  if (!filled(e.username) && !filled(e.profileUrl) && !filled(e.postUrl)) errors.push('identity');
  if ([e.profileUrl, e.postUrl].some((u) => filled(u) && !isWebUrl(u!.trim()))) errors.push('url');
  if (!e.label || !LABELS.includes(e.label)) errors.push('label'); // exactly one, and nothing preselected
  if (e.label === 'officially_verified' && !filled(e.labelEvidence)) errors.push('authority');
  if (!e.platform || !PLATFORMS.includes(e.platform)) errors.push('platform');
  if (!e.incident || !INCIDENTS.includes(e.incident)) errors.push('incident');
  const at = e.observedAt ? Date.parse(e.observedAt) : NaN;
  if (Number.isNaN(at) || at > Date.now() + 60_000) errors.push('time');
  if (!Array.isArray(e.includeIn) || e.includeIn.some((p) => !PACKS.includes(p))) errors.push('pack');
  return errors;
}
