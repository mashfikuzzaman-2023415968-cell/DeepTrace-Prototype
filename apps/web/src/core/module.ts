// Module discovery (spec 4.3): every `src/modules/<id>/module.ts` default-exports a manifest; nothing registers by hand.
import type { ComponentType } from 'react';
import type { Case, Lang, ModuleId, ScenarioId } from './contracts';
import type { Shell } from './routes';

export type { Shell };

/** What a feature module tells the spine about itself. */
export interface ModuleManifest {
  id: ModuleId;
  routes: { path: string; shell: Shell; load: () => Promise<{ default: ComponentType }> }[];
  i18n: Record<Lang, () => Promise<{ default: Record<string, unknown> }>>;
  hubTiles?: { order: number; route: string; icon: string; titleKey: string; bodyKey: string; show?: (c: Case) => boolean }[];
  demo?: { contribute(caseId: string, s: ScenarioId): Promise<void> }; // called by loadScenario
  api?: Record<string, unknown>; // read-only functions other modules may call
}

const found = import.meta.glob<{ default: ModuleManifest }>('../modules/*/module.ts', { eager: true });

/** All module manifests, found at build time. */
export const manifests: ModuleManifest[] = Object.values(found).map((m) => m.default);

/** Another module's read-only `api` export: the only allowed cross-module import (spec 4.3). */
export function getModuleApi<T = Record<string, unknown>>(id: ModuleId): T | undefined {
  return manifests.find((m) => m.id === id)?.api as T | undefined;
}
