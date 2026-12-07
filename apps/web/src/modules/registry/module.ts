import type { ModuleManifest } from '@/core/module';

/** Manifest of the registry module (built in phase 2). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'registry',
  routes: [
    { path: '/app/registry', shell: 'app', load: () => import('./pages/RegistryPage') },
    { path: '/app/registry/edit/:id?', shell: 'app', load: () => import('./pages/RegistryEditIdPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
