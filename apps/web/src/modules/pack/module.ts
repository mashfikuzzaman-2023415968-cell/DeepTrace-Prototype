import type { ModuleManifest } from '@/core/module';
import { caseStore } from '@/core/store';
import type { PackChoice } from './lib/model';

/** Manifest of the pack module (built in phase 3). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: 'pack',
  routes: [
    { path: '/app/pack', shell: 'app', load: () => import('./pages/PackPage') },
    { path: '/app/pack/print', shell: 'print', load: () => import('./pages/PackPrintPage') },
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
  hubTiles: [{ order: 55, route: '/app/pack', icon: 'FileText', titleKey: 'hub.title', bodyKey: 'hub.body' }],
  // Demo beat 6 opens the print page directly, so a scenario comes with a fictional PCSW choice: every sealed item and
  // the accounts already marked for PCSW and the source graph; signals and the notes stay out. A real case always starts with nothing chosen.
  demo: {
    contribute: async () => {
      const [evidence, registry] = await Promise.all([caseStore.listEvidence(), caseStore.listRegistry()]);
      if (!evidence.length) return;
      await caseStore.setExt<PackChoice>('pack', { variant: 'pcsw', evidenceIds: evidence.map((e) => e.id),
        registryIds: registry.filter((r) => r.includeIn.includes('pcsw')).map((r) => r.id), includeSignals: false, includeStory: false,
        includeGraph: true }); // beat 6 shows the source graph in the pack
    },
  },
};

export default manifest;
