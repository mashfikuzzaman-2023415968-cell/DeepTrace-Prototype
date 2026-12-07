import type { ModuleManifest } from '@/core/module';

/** Manifest of the monitor module (built in phase 2). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'monitor',
  routes: [
    { path: '/app/monitor', shell: 'app', load: () => import('./pages/MonitorPage') },
    { path: '/app/monitor/review/:alertId', shell: 'app', load: () => import('./pages/MonitorReviewAlertIdPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
