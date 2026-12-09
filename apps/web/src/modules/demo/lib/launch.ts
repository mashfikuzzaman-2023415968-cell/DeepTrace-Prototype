// Runs one presenter step without the dev-only `window.__dt`, so it works in the offline `npm run demo` build too.
import { loadScenario } from '@/core/demo/seed';
import { caseStore } from '@/core/store';
import type { Step } from './beats';

/** Loads the step's scenario (if any) and returns the concrete path to open, with `:id` filled in. */
export async function launch(step: Step): Promise<string> {
  if (step.scenario) await loadScenario(step.scenario);
  if (!step.route.includes(':id')) return step.route;
  // Beat 4 opens the signals of the sealed S1 screenshot: the only evidence item with a picture (sha256).
  const shot = (await caseStore.listEvidence()).find((e) => e.kind === 'screenshot' && e.sha256);
  if (!shot) throw new Error('demo: no sealed screenshot to open');
  return step.route.replace(':id', shot.id);
}
