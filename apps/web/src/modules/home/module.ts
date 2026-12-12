import { lazy } from 'react';
import type { ModuleManifest } from '@/core/module';

/** Manifest of the home module (built in phase 1). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'home',
  routes: [
    { path: '/', shell: 'public', load: () => import('./pages/IndexPage') },
    { path: '/help', shell: 'public', load: () => import('./pages/HelpPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // The floating Law-Mate for the app shell (after the PIN only), loaded on first use so the app stays light.
  api: { AppCompanion: lazy(() => import('./components/AppCompanion')) },
};

export default manifest;
