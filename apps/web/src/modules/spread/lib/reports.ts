/**
 * Platform reports (FR-5.7): per platform, the public links on the map and in the registry, a text the person copies
 * into the platform's own report form, and "Mark as submitted". The app sends nothing to any platform; the status is
 * simulated and badged so.
 */
import type { DistNode, Platform, RegistryEntry, RegistryLabel } from '@/core/contracts';
import { caseStore } from '@/core/store';
import { saveRegistryEntry } from './registryWrite';

/** The report tabs. `other` collects every platform without its own tab. */
export type ReportKey = 'telegram' | 'facebook' | 'instagram' | 'other';
/** Tabs always shown; the others only when they have a link. */
export const ALWAYS: ReportKey[] = ['telegram', 'facebook'];
/** All tabs in order. */
export const REPORT_KEYS: ReportKey[] = ['telegram', 'facebook', 'instagram', 'other'];

/** The tab a platform belongs to. */
export function reportKey(p: Platform): ReportKey {
  return p === 'telegram' || p === 'facebook' || p === 'instagram' ? p : 'other';
}

/** The public links of one tab: map nodes first (in the given order), then registry links, each once. */
export function reportLinks(key: ReportKey, nodes: DistNode[], registry: RegistryEntry[]): string[] {
  const urls = [
    ...nodes.filter((n) => reportKey(n.platform) === key).map((n) => n.url),
    ...registry.filter((r) => reportKey(r.platform) === key).flatMap((r) => [r.postUrl, r.profileUrl]),
  ];
  return [...new Set(urls.filter((u): u is string => !!u))];
}

/** True when every registry entry of the tab is marked submitted (and there is at least one). */
export function isSubmitted(key: ReportKey, registry: RegistryEntry[]): boolean {
  const mine = registry.filter((r) => reportKey(r.platform) === key);
  return mine.length > 0 && mine.every((r) => r.reportStatus?.state === 'submitted');
}

/** The label after a report: `reported`, but an official verification is never downgraded (FR-14.2). */
export function labelAfterReport(label: RegistryLabel): RegistryLabel {
  return label === 'officially_verified' ? label : 'reported';
}

/** Marks every registry entry of the tab as submitted (simulated: the app cannot see the platform). */
export async function markSubmitted(key: ReportKey, now = new Date().toISOString()): Promise<RegistryEntry[]> {
  const registry = await caseStore.listRegistry();
  return Promise.all(registry.map(async (r) => (reportKey(r.platform) !== key ? r : (await saveRegistryEntry({
    ...r,
    label: labelAfterReport(r.label),
    reportStatus: { platform: r.platform, state: 'submitted', updatedAt: now, simulated: true },
  })) ?? r))); // an entry the registry guard refuses stays as it was
}
