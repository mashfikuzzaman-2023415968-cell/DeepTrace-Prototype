import type { ModuleManifest } from '@/core/module';

/** Manifest of the home module (built in phase 1). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'home',
  routes: [
    { path: '/', shell: 'public', load: () => import('./pages/IndexPage') },
    { path: '/help', shell: 'public', load: () => import('./pages/HelpPage') },
    { path: '/how-it-works', shell: 'public', load: () => import('./pages/HowPage') },
    { path: '/law', shell: 'public', load: () => import('./pages/LawPage') },
    { path: '/who-it-serves', shell: 'public', load: () => import('./pages/WhoPage') },
    { path: '/institutions', shell: 'public', load: () => import('./pages/InstitutionsPage') },
    { path: '/faq', shell: 'public', load: () => import('./pages/FaqPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
