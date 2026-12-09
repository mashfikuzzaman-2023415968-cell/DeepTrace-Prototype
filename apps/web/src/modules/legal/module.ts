import { bus } from '@/core/events';
import type { ModuleManifest } from '@/core/module';
import { legalCardTitle, SERVICES } from './lib/data';
import { refreshPlan } from './lib/plan';
import { route } from './lib/route';

// The plan follows the answers and the evidence: rebuild it whenever either changes (spec 8.1).
bus.on('triage:updated', () => void refreshPlan());
bus.on('evidence:sealed', () => void refreshPlan());
// A new monitoring alert waits for review (R16): show it in the plan at once (p2-salwa hand-off).
bus.on('monitoring:changed', () => void refreshPlan());

/** Manifest of the legal module (built in phase 1). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'legal',
  routes: [
    { path: '/app/plan', shell: 'app', load: () => import('./pages/PlanPage') },
    { path: '/app/law', shell: 'app', load: () => import('./pages/LawPage') },
    { path: '/app/law/:cardId', shell: 'app', load: () => import('./pages/LawCardIdPage') },
    { path: '/app/family-card', shell: 'app', load: () => import('./pages/FamilyCardPage') },
    { path: '/app/services', shell: 'app', load: () => import('./pages/ServicesPage') },
    { path: '/app/authorisation', shell: 'app', load: () => import('./pages/AuthorisationPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 20, route: '/app/plan', icon: 'ListChecks', titleKey: 'hub.title', bodyKey: 'hub.body' }],
  // The seed adds the evidence after the answers, so the plan is rebuilt once everything is in (seal_evidence done).
  demo: { contribute: async () => void (await refreshPlan()) },
  // Read-only functions for other modules (spec 4.3): the threat module routes with the same engine and takes its
  // phone numbers and sites from the same directory, so no number is ever typed twice.
  api: { route, legalCardTitle, service: (id: string) => SERVICES.find((s) => s.id === id) },
};

export default manifest;
