import type { ModuleManifest } from '@/core/module';

/** Manifest of the ladder module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'ladder',
  routes: [
    { path: '/app/ladder', shell: 'app', load: () => import('./pages/LadderPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // "What happens next": the escalation ladder and check-ins after a report (proposal 10.4).
  hubTiles: [{ order: 35, route: '/app/ladder', icon: 'Route', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
