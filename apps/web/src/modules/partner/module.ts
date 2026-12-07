import type { ModuleManifest } from '@/core/module';

/** Manifest of the partner module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'partner',
  routes: [
    { path: '/app/handover', shell: 'app', load: () => import('./pages/HandoverPage') },
    { path: '/partner', shell: 'partner', load: () => import('./pages/PartnerPage') },
    { path: '/partner/h/:token', shell: 'partner', load: () => import('./pages/PartnerHTokenPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
