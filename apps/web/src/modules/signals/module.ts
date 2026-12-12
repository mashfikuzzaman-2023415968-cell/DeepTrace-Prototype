import type { ModuleManifest } from '@/core/module';
import type { runAiCheck } from './lib/ai';

/** Manifest of the signals module (built in phase 2). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'signals',
  routes: [
    { path: '/app/signals/:id', shell: 'app', load: () => import('./pages/SignalsIdPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  // CP-14: Find copies runs the same consented AI check (to get the embedding) through here.
  api: {
    runAiCheck: (...a: Parameters<typeof runAiCheck>) => import('./lib/ai').then((m) => m.runAiCheck(...a)),
  },
};

export default manifest;
