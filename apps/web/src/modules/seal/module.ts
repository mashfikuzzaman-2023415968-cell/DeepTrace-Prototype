import type { ModuleManifest } from '@/core/module';

/** Manifest of the seal module (built in phase 1). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'seal',
  routes: [
    { path: '/app/seal', shell: 'app', load: () => import('./pages/SealPage') },
    { path: '/app/evidence', shell: 'app', load: () => import('./pages/EvidencePage') },
    { path: '/app/evidence/:id', shell: 'app', load: () => import('./pages/EvidenceIdPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // The hub (entry module) shows one tile per manifest, in order; sealing is the first thing a survivor does.
  hubTiles: [{ order: 10, route: '/app/seal', icon: 'Fingerprint', titleKey: 'hub.title', bodyKey: 'hub.body' }],
};

export default manifest;
