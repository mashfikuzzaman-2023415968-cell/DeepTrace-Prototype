// The six shared e2e helpers (spec 9.2). Frozen after P0: add, never change, by contract patch.
import { expect, type Page } from '@playwright/test';
import type { Lang, ScenarioId } from '../src/core/contracts';

/** Loads a fictional scenario through the dev-only `window.__dt` hook (p0-salwa's seed). */
export async function loadScenario(page: Page, id: ScenarioId) {
  await page.waitForFunction(() => 'loadScenario' in ((window as unknown as { __dt?: object }).__dt ?? {}));
  await page.evaluate((s) => (window as unknown as { __dt: { loadScenario(s: string): Promise<void> } }).__dt.loadScenario(s), id);
}

/** Unlocks the vault with the demo PIN 2468 (setting it first if none exists), in this page's memory.
 *  Goes through the session module, not the PIN pad, so it works on every phase. Navigate in-app afterwards
 *  (`goInApp`): a full page load locks again by design. */
export async function unlock(page: Page) {
  await page.evaluate(async () => {
    const path = '/src/core/store/session.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { session } = await import(/* @vite-ignore */ path);
    if (!(await session.hasPin())) await session.setPin('2468');
    if (!(await session.unlock('2468'))) throw new Error('demo PIN 2468 rejected');
  });
}

/** Client-side navigation that keeps the unlocked session (React Router listens to popstate). */
export async function goInApp(page: Page, path: string) {
  await page.evaluate((p) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
}

/** Starts watching requests; call the returned function at the end to assert no image bytes left the device. */
export function assertNoImageUpload(page: Page) {
  const bad: string[] = [];
  page.on('request', (r) => {
    const type = r.headers()['content-type'] ?? '';
    const size = r.postDataBuffer()?.length ?? 0;
    if (/^(image\/|multipart\/form-data|application\/octet-stream)/.test(type) || size > 65_536) bad.push(`${r.method()} ${r.url()} ${type} ${size}B`);
  });
  return () => expect(bad, 'requests carrying images or large bodies').toEqual([]);
}

/** Starts watching requests; call the returned function at the end to assert every request went to localhost. */
export function assertOnlyLocalhost(page: Page) {
  const bad: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (/^(https?|wss?):$/.test(u.protocol) && !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)) bad.push(r.url());
  });
  return () => expect(bad, 'requests leaving localhost').toEqual([]);
}

/** Fails if the page is wider than the viewport. */
export async function assertNoHorizontalScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll, 'horizontal scroll').toBeLessThanOrEqual(client);
}

/** Switches the language the way the toggle persists it, then reloads. */
export async function setLang(page: Page, lang: Lang) {
  await page.evaluate((l) => localStorage.setItem('dt.lang', l), lang);
  await page.reload();
}

/** Signs a partner tab in with the demo partner access key (CP-13), on whichever partner page it is showing. */
export async function signInPartner(page: Page) {
  await page.getByLabel(/^(Partner access key|সহযোগী অ্যাক্সেস কি)$/).fill('partner-demo');
  await page.getByRole('button', { name: /^(Sign in|সাইন ইন)$/ }).click();
}
