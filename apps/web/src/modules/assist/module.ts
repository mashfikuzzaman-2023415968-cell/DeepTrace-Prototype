import type { ModuleManifest } from '@/core/module';

/** Manifest of the assist module (phase 6, CP-14): the response assistant. Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'assist',
  routes: [{ path: '/app/assist', shell: 'app', load: () => import('./pages/AssistPage') }],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 22, route: '/app/assist', icon: 'MessagesSquare', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
