import type { ModuleManifest } from '@/core/module';
import { validateEntry } from './lib/validate';

/** Manifest of the registry module (phase 2). Routes must match core/routes.ts exactly. `api.validateEntry` lets other modules check an entry before they write it. */
const manifest: ModuleManifest = {
  id: 'registry',
  routes: [
    { path: '/app/registry', shell: 'app', load: () => import('./pages/RegistryPage') },
    { path: '/app/registry/edit/:id?', shell: 'app', load: () => import('./pages/RegistryEditIdPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 40, route: '/app/registry', icon: 'Users', titleKey: 'hub.title', bodyKey: 'hub.body' }],
  api: { validateEntry },
};

export default manifest;
