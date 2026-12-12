import type { ModuleManifest } from '@/core/module';

/** Manifest of the prevent module (phase 6, CP-14): StopNCII and Take It Down. Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'prevent',
  routes: [{ path: '/app/prevent', shell: 'app', load: () => import('./pages/PreventPage') }],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 26, route: '/app/prevent', icon: 'ShieldPlus', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
