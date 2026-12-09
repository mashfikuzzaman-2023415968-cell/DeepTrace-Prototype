import type { ModuleManifest } from '@/core/module';
import { getMode } from './lib/monitor';

/** Manifest of the monitor module (p2-salwa: survivor-controlled monitoring). Routes match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'monitor',
  routes: [
    { path: '/app/monitor', shell: 'app', load: () => import('./pages/MonitorPage') },
    { path: '/app/monitor/review/:alertId', shell: 'app', load: () => import('./pages/MonitorReviewAlertIdPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // Always listed, so a survivor can find the controls; the tile itself says monitoring is off unless turned on.
  hubTiles: [{ order: 60, route: '/app/monitor', icon: 'Radar', titleKey: 'hub.title', bodyKey: 'hub.body' }],
  // Read-only, for other modules (privacy lists what is on the server): 'manual', 'opt_in' or 'evidence_only'.
  api: { getMode },
};

export default manifest;
