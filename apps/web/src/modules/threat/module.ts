import type { ModuleManifest } from '@/core/module';

/** Manifest of the threat module (built in phase 2). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'threat',
  routes: [
    { path: '/app/threat', shell: 'app', load: () => import('./pages/ThreatPage') },
    { path: '/app/threat/safety', shell: 'app', load: () => import('./pages/ThreatSafetyPage') },
    { path: '/app/threat/accounts', shell: 'app', load: () => import('./pages/ThreatAccountsPage') },
    { path: '/app/threat/prevent', shell: 'app', load: () => import('./pages/ThreatPreventPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // "Someone is threatening me": the way in for a survivor who comes before anything is published (proposal 6.5).
  hubTiles: [{ order: 15, route: '/app/threat', icon: 'ShieldAlert', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
