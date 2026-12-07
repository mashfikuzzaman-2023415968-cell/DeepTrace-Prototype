import type { ModuleManifest } from '@/core/module';

/** Manifest of the demo module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'demo',
  routes: [
    { path: '/demo', shell: 'public', load: () => import('./pages/DemoPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
