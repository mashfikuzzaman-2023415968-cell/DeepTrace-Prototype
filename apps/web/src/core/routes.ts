// The 48 routes of spec 4.4 (43, plus 3 in phase 6, CP-14, plus 2 in phase 8, CP-16): the single source of truth. `npm run lint:spec` reads every quoted string that
// starts with "/" in this file and compares it with ownership.yaml, so no other such string may appear here.
import type { ModuleId } from './contracts';

/** Which chrome wraps a route (spec 4.3). */
export type Shell = 'public' | 'app' | 'partner' | 'print';

/** One route: its path, the module that builds it, its shell and the phase it is built in (placeholder text). */
export interface RouteDef { path: string; module: ModuleId; shell: Shell; phase: 1 | 2 | 3 | 6 | 8 }

export const ROUTES: readonly RouteDef[] = [
  { path: '/', module: 'home', shell: 'public', phase: 1 },
  { path: '/help', module: 'home', shell: 'public', phase: 1 },
  { path: '/app', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/start', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/danger', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/age', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/child', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/pin', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/unlock', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/situation', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/wish', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/home', module: 'entry', shell: 'app', phase: 1 },
  { path: '/app/seal', module: 'seal', shell: 'app', phase: 1 },
  { path: '/app/evidence', module: 'seal', shell: 'app', phase: 1 },
  { path: '/app/evidence/:id', module: 'seal', shell: 'app', phase: 1 },
  { path: '/app/plan', module: 'legal', shell: 'app', phase: 1 },
  { path: '/app/law', module: 'legal', shell: 'app', phase: 1 },
  { path: '/app/law/:cardId', module: 'legal', shell: 'app', phase: 1 },
  { path: '/app/family-card', module: 'legal', shell: 'app', phase: 1 },
  { path: '/app/services', module: 'legal', shell: 'app', phase: 1 },
  { path: '/app/authorisation', module: 'legal', shell: 'app', phase: 1 },
  { path: '/app/signals/:id', module: 'signals', shell: 'app', phase: 2 },
  { path: '/app/registry', module: 'registry', shell: 'app', phase: 2 },
  { path: '/app/registry/edit/:id?', module: 'registry', shell: 'app', phase: 2 },
  { path: '/app/spread', module: 'spread', shell: 'app', phase: 2 },
  { path: '/app/spread/link', module: 'spread', shell: 'app', phase: 2 },
  { path: '/app/spread/map', module: 'spread', shell: 'app', phase: 2 },
  { path: '/app/reports', module: 'spread', shell: 'app', phase: 2 },
  { path: '/app/threat', module: 'threat', shell: 'app', phase: 2 },
  { path: '/app/threat/safety', module: 'threat', shell: 'app', phase: 2 },
  { path: '/app/threat/accounts', module: 'threat', shell: 'app', phase: 2 },
  { path: '/app/threat/prevent', module: 'threat', shell: 'app', phase: 2 },
  { path: '/app/monitor', module: 'monitor', shell: 'app', phase: 2 },
  { path: '/app/monitor/review/:alertId', module: 'monitor', shell: 'app', phase: 2 },
  { path: '/app/pack', module: 'pack', shell: 'app', phase: 3 },
  { path: '/app/pack/print', module: 'pack', shell: 'print', phase: 3 },
  { path: '/app/handover', module: 'partner', shell: 'app', phase: 3 },
  { path: '/partner', module: 'partner', shell: 'partner', phase: 3 },
  { path: '/partner/h/:token', module: 'partner', shell: 'partner', phase: 3 },
  { path: '/app/ladder', module: 'ladder', shell: 'app', phase: 3 },
  { path: '/app/privacy', module: 'privacy', shell: 'app', phase: 3 },
  { path: '/demo', module: 'demo', shell: 'public', phase: 3 },
  { path: '/dashboard', module: 'dashboard', shell: 'partner', phase: 3 },
  { path: '/app/discover', module: 'discover', shell: 'app', phase: 6 },
  { path: '/app/assist', module: 'assist', shell: 'app', phase: 6 },
  { path: '/app/prevent', module: 'prevent', shell: 'app', phase: 6 },
  { path: '/app/exposure', module: 'exposure', shell: 'app', phase: 8 },
  { path: '/app/exposure/occurrence/:id', module: 'exposure', shell: 'app', phase: 8 },
];
