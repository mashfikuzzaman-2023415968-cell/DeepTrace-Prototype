import type { ModuleManifest } from '@/core/module';

/** Manifest of the pack module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'pack',
  routes: [
    { path: '/app/pack', shell: 'app', load: () => import('./pages/PackPage') },
    { path: '/app/pack/print', shell: 'print', load: () => import('./pages/PackPrintPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 50, route: '/app/pack', icon: 'FileText', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
