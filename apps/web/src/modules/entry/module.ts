import type { ModuleManifest } from '@/core/module';

/** Manifest of the entry module (built in phase 1). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'entry',
  routes: [
    { path: '/app', shell: 'app', load: () => import('./pages/IndexPage') },
    { path: '/app/start', shell: 'app', load: () => import('./pages/StartPage') },
    { path: '/app/danger', shell: 'app', load: () => import('./pages/DangerPage') },
    { path: '/app/age', shell: 'app', load: () => import('./pages/AgePage') },
    { path: '/app/child', shell: 'app', load: () => import('./pages/ChildPage') },
    { path: '/app/pin', shell: 'app', load: () => import('./pages/PinPage') },
    { path: '/app/unlock', shell: 'app', load: () => import('./pages/UnlockPage') },
    { path: '/app/situation', shell: 'app', load: () => import('./pages/SituationPage') },
    { path: '/app/wish', shell: 'app', load: () => import('./pages/WishPage') },
    { path: '/app/home', shell: 'app', load: () => import('./pages/HomePage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
