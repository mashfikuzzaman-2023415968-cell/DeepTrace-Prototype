import type { ModuleManifest } from '@/core/module';
import { checkDeletionPolicy, markOpened } from './lib/deletion';

/** Manifest of the privacy module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'privacy',
  routes: [
    { path: '/app/privacy', shell: 'app', load: () => import('./pages/PrivacyPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // "Your privacy": what is kept where, withdraw, and Delete everything (FR-12.1).
  hubTiles: [{ order: 90, route: '/app/privacy', icon: 'ShieldCheck', titleKey: 'hub.title', bodyKey: 'hub.body' }],
  // CP-14: the deletion policy, checked by entry on the unlock screen and moved forward after every unlock.
  api: { checkDeletionPolicy, markOpened },
};

export default manifest;
