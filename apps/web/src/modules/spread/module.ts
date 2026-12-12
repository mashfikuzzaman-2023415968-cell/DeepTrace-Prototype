import type { ModuleManifest } from '@/core/module';
import type { addCollectionMatch, addTraceResult } from './lib/spread';

/** Manifest of the spread module (built in phase 2). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'spread',
  routes: [
    { path: '/app/spread', shell: 'app', load: () => import('./pages/SpreadPage') },
    { path: '/app/spread/link', shell: 'app', load: () => import('./pages/SpreadLinkPage') },
    { path: '/app/spread/map', shell: 'app', load: () => import('./pages/SpreadMapPage') },
    { path: '/app/reports', shell: 'app', load: () => import('./pages/ReportsPage') },
  ],
  hubTiles: [{ order: 30, route: '/app/spread', icon: 'Share2', titleKey: 'hub.title', bodyKey: 'hub.body' }],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // CP-14: Find copies (discover) adds an approved result to this map through here, so the map keeps one set of rules.
  api: {
    addCollectionMatch: (...a: Parameters<typeof addCollectionMatch>) => import('./lib/spread').then((m) => m.addCollectionMatch(...a)),
    // CP-15: live tracing adds a link it opened and matched, with the same rules plus "observed forward".
    addTraceResult: (...a: Parameters<typeof addTraceResult>) => import('./lib/spread').then((m) => m.addTraceResult(...a)),
  },
};

export default manifest;
