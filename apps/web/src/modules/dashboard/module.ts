import type { ModuleManifest } from '@/core/module';

/** Manifest of the dashboard module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'dashboard',
  routes: [
    { path: '/dashboard', shell: 'partner', load: () => import('./pages/DashboardPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
