// The app's three stages ("Seal it. Prove it. Get help.") and the screens in each, for the sidebar, the hub and
// the "How this works" guide. Labels come from each module's hub tile, so a module renaming its tile renames it here.
import {
  BookOpen, FileText, Fingerprint, FolderLock, House, LifeBuoy, ListChecks, MessagesSquare, Radar, Route, Search, Send, Share2,
  ShieldAlert, ShieldCheck, ShieldPlus, Users, type LucideIcon,
} from 'lucide-react';
import { manifests } from '../module';

/** Lucide icons by the name a hub tile declares (plus the shell's own), imported one by one to keep the bundle small. */
export const ICONS: Record<string, LucideIcon> = {
  BookOpen, FileText, Fingerprint, FolderLock, House, LifeBuoy, ListChecks, MessagesSquare, Radar, Route, Search, Send, Share2,
  ShieldAlert, ShieldCheck, ShieldPlus, Users,
};

/** One stage id. */
export type StageId = 'seal' | 'prove' | 'help';

/** The three stages and their screens, in the order a survivor usually meets them. */
export const STAGES: { id: StageId; routes: string[] }[] = [
  { id: 'seal', routes: ['/app/seal', '/app/evidence', '/app/registry'] },
  { id: 'prove', routes: ['/app/discover', '/app/exposure', '/app/spread', '/app/monitor', '/app/pack'] },   // discover: CP-14
  { id: 'help', routes: ['/app/plan', '/app/assist', '/app/handover', '/app/threat', '/app/prevent', '/app/ladder'] },   // assist, prevent: CP-14
];

/** A screen in the navigation: where it goes, its icon, and the i18n key of its label (`ns:key`). */
export interface NavItem { route: string; icon: string; label: string; body?: string }

/** Screens without a hub tile get a core label. */
const EXTRA: Record<string, NavItem> = {
  '/app/home': { route: '/app/home', icon: 'House', label: 'core:nav.home' },
  '/app/evidence': { route: '/app/evidence', icon: 'FolderLock', label: 'core:nav.evidence', body: 'core:nav.evidenceBody' },
  '/app/services': { route: '/app/services', icon: 'LifeBuoy', label: 'core:nav.services' },
};

const TILES: Record<string, NavItem> = Object.fromEntries(
  manifests.flatMap((m) => (m.hubTiles ?? []).map((x) => [x.route, {
    route: x.route, icon: x.icon, label: `${m.id}:${x.titleKey}`, body: `${m.id}:${x.bodyKey}`,
  }])),
);

/** The nav item for a route, or undefined when no module offers that screen. */
export const navItem = (route: string): NavItem | undefined => TILES[route] ?? EXTRA[route];

/** i18n namespaces the nav labels live in. */
export const NAV_NS = [...new Set(['core', ...manifests.filter((m) => m.hubTiles?.length).map((m) => m.id)])];

/** The stage a path belongs to (a detail page counts as its list's stage). */
export const stageOf = (path: string): StageId | undefined =>
  STAGES.find((s) => s.routes.some((r) => path === r || path.startsWith(`${r}/`)))?.id;
