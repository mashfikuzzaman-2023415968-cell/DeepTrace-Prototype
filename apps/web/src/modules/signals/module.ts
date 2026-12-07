import type { ModuleManifest } from '@/core/module';

/** Manifest of the signals module (built in phase 2). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'signals',
  routes: [
    { path: '/app/signals/:id', shell: 'app', load: () => import('./pages/SignalsIdPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
