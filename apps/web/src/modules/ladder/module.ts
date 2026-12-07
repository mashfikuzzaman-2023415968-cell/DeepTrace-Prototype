import type { ModuleManifest } from '@/core/module';

/** Manifest of the ladder module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'ladder',
  routes: [
    { path: '/app/ladder', shell: 'app', load: () => import('./pages/LadderPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
