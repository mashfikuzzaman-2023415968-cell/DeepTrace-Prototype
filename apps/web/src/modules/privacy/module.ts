import type { ModuleManifest } from '@/core/module';

/** Manifest of the privacy module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'privacy',
  routes: [
    { path: '/app/privacy', shell: 'app', load: () => import('./pages/PrivacyPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
