// Runs one presenter step without the dev-only `window.__dt`, so it works in the offline `npm run demo` build too.
import { loadScenario } from '@/core/demo/seed';
import { getModuleApi } from '@/core/module';
import { caseStore } from '@/core/store';
import type { Step } from './beats';

/** Loads the step's scenario (if any) and returns the concrete path to open, with `:id` filled in. */
export async function launch(step: Step): Promise<string> {
  // `keep`: an open case stays (locked or empty means load); getActiveCase throws while locked
  const open = step.keep ? await caseStore.getActiveCase().catch(() => null) : null;
  if (step.scenario && !open) await loadScenario(step.scenario);
  if (step.optIn) {
    const monitor = getModuleApi<{ startWatch(c: object): Promise<boolean> }>('monitor');
    // The S1 seed keeps monitoring off (nothing on by default); the beat shows it three months after she opted in.
    if (!(await caseStore.getMonitoring()).enabled && !(await monitor?.startWatch({ sources: ['simulated_public_feed'], days: 90, notifications: 'in_app' })))
      throw new Error('demo: could not turn monitoring on');
  }
  if (!step.route.includes(':id')) return step.route;
  // Beat 4 opens the signals of the sealed S1 screenshot: the only evidence item with a picture (sha256).
  const shot = (await caseStore.listEvidence()).find((e) => e.kind === 'screenshot' && e.sha256);
  if (!shot) throw new Error('demo: no sealed screenshot to open');
  return step.route.replace(':id', shot.id);
}
