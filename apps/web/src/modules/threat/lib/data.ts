// The account checklist (FR-13.4) as data: YAML so a reviewer can check every link in the repo; parsed once at import.
import { parse } from 'yaml';
import platformsSrc from '../data/platforms.yaml?raw';

/** The five things to check on every platform (proposal 6.5 B4), in the order they are shown. */
export type CheckItem = 'password' | 'twofactor' | 'sessions' | 'recovery' | 'friends';

/** One platform of the checklist: its general help page and the item pages that were confirmed to exist. */
export interface PlatformEntry { id: string; name: string; help: string; links: Partial<Record<CheckItem, string>> }

/** The whole checklist file. */
export interface Checklist { version: string; last_verified: string; verified_by_hand: boolean; items: CheckItem[]; platforms: PlatformEntry[] }

export const CHECKLIST: Checklist = parse(platformsSrc);

/** The help page for one item: its own confirmed page, or the platform's help page. */
export function helpUrl(p: PlatformEntry, item: CheckItem): string {
  return p.links[item] ?? p.help;
}

/** The key under which one tick is saved in `case.ext.threat.checklist`. */
export const checkKey = (platform: string, item: CheckItem) => `${platform}.${item}`;

/** A platform's display name ("WhatsApp"), from the checklist when it is there, otherwise the id with a capital. */
export function platformName(id: string): string {
  return CHECKLIST.platforms.find((p) => p.id === id)?.name ?? id.charAt(0).toUpperCase() + id.slice(1);
}
