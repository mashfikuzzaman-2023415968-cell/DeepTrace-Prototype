/**
 * Presenter and test hook (spec 5.1, 9.2): `window.__dt.loadScenario('s1-fake-page')`.
 * Installed only in dev, or with `?demo=1`, so a normal visitor never gets it. Imported once by `main.tsx`.
 */
import type { ScenarioId } from '../contracts';
import { loadScenario } from './seed';

declare global {
  interface Window { __dt?: { loadScenario(id: ScenarioId): Promise<string> } }
}

/** Loads the scenario, then navigates in-app (keeping the unlocked session, as the e2e `goInApp` helper does). */
async function loadAndOpen(id: ScenarioId): Promise<string> {
  const route = await loadScenario(id);
  history.pushState(null, '', route);
  dispatchEvent(new PopStateEvent('popstate')); // the router listens to popstate
  return route;
}

if (import.meta.env.DEV || new URLSearchParams(location.search).get('demo') === '1') {
  window.__dt = { ...window.__dt, loadScenario: loadAndOpen };
}
