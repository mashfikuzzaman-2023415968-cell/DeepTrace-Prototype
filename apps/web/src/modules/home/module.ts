import type { ModuleManifest } from '@/core/module';

/** Manifest of the home module (built in phase 1). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'home',
  routes: [
    { path: '/', shell: 'public', load: () => import('./pages/IndexPage') },
    { path: '/help', shell: 'public', load: () => import('./pages/HelpPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
