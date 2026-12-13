import type { ModuleManifest } from '@/core/module';

/** Manifest of the exposure module (phase 8, CP-16): Exposure intelligence. Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'exposure',
  routes: [
    { path: '/app/exposure', shell: 'app', load: () => import('./pages/ExposurePage') },
    { path: '/app/exposure/occurrence/:id', shell: 'app', load: () => import('./pages/OccurrencePage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 33, route: '/app/exposure', icon: 'Radar', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
