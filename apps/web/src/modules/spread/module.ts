import type { ModuleManifest } from '@/core/module';

/** Manifest of the spread module (built in phase 2). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'spread',
  routes: [
    { path: '/app/spread', shell: 'app', load: () => import('./pages/SpreadPage') },
    { path: '/app/spread/link', shell: 'app', load: () => import('./pages/SpreadLinkPage') },
    { path: '/app/spread/map', shell: 'app', load: () => import('./pages/SpreadMapPage') },
    { path: '/app/reports', shell: 'app', load: () => import('./pages/ReportsPage') },
  ],
  hubTiles: [{ order: 30, route: '/app/spread', icon: 'Share2', titleKey: 'hub.title', bodyKey: 'hub.body' }],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
