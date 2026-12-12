import type { ModuleManifest } from '@/core/module';

/** Manifest of the discover module (phase 6, CP-14): Find copies. Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'discover',
  routes: [{ path: '/app/discover', shell: 'app', load: () => import('./pages/DiscoverPage') }],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 32, route: '/app/discover', icon: 'Search', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
