import type { ModuleManifest } from '@/core/module';

/** Manifest of the legal module (built in phase 1). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'legal',
  routes: [
    { path: '/app/plan', shell: 'app', load: () => import('./pages/PlanPage') },
    { path: '/app/law', shell: 'app', load: () => import('./pages/LawPage') },
    { path: '/app/law/:cardId', shell: 'app', load: () => import('./pages/LawCardIdPage') },
    { path: '/app/family-card', shell: 'app', load: () => import('./pages/FamilyCardPage') },
    { path: '/app/services', shell: 'app', load: () => import('./pages/ServicesPage') },
    { path: '/app/authorisation', shell: 'app', load: () => import('./pages/AuthorisationPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
