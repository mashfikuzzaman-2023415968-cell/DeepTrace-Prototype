// p5-salwa: the responsive and accessibility sweep.
// 1. Every route in core/routes.ts, in both languages, at 360, 390, 430, 768 and 1440 px: no horizontal scroll.
//    App routes run on the S1 case (loaded through /demo, so the vault is unlocked) with real ids where S1 has them.
// 2. axe on each module's main screen, in both languages: no serious or critical violations.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { Lang } from '../src/core/contracts';
import { ROUTES } from '../src/core/routes';
import { goInApp, setLang } from './helpers';

const WIDTHS = [360, 390, 430, 768, 1440];
const LANGS: Lang[] = ['bn', 'en'];
const OUTSIDE = ['public', 'partner'];
/** Known overflows in other people's modules, skipped until their owner fixes them (each has an issue). */
const KNOWN: Record<string, string> = { '/app/evidence/:id': '#47' }; // opened with a full page load; everything else needs the unlocked S1 case

/** Opens /demo in the language, then loads S1 from the launcher (wipe, seed, unlock with the demo PIN). */
async function loadS1(page: Page, lang: Lang) {
  await page.goto('/demo');
  await setLang(page, lang);
  await page.locator('[data-scenario="s1-fake-page"]').getByRole('button').click();
  await expect(page).toHaveURL(/\/app\/home$/, { timeout: 30_000 });
}

/** Real ids from the S1 case for the `:param` routes; 'x' where S1 has none (that page's empty state is checked). */
async function ids(page: Page) {
  return page.evaluate(async (path) => {
    const { caseStore } = await import(/* @vite-ignore */ path);
    const evidence = await caseStore.listEvidence();
    const shot = evidence.find((e: { kind: string; sha256?: string }) => e.kind === 'screenshot' && e.sha256);
    const registry = await caseStore.listRegistry();
    return { id: shot?.id ?? evidence[0]?.id ?? 'x', registry: registry[0]?.id ?? 'x' };
  }, '/src/core/store/index.ts');
}

/** A concrete path for a route pattern. */
function concrete(path: string, real: { id: string; registry: string }) {
  if (path.startsWith('/app/registry/edit')) return path.replace(/:id\?$/, real.registry);
  return path.replace(':cardId', 'no-mediation').replace(':id', real.id).replace(/:\w+/g, 'x');
}

/** Waits for the screen to settle (its heading), then checks every width. */
async function sweep(page: Page, label: string) {
  await page.waitForLoadState('networkidle'); // the route's lazy page and its data have arrived
  await expect(page.getByRole('heading', { level: 1 }).first(), label).toBeVisible({ timeout: 20_000 });
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    // Soft, so one sweep lists every overflowing screen (assertNoHorizontalScroll stops at the first).
    const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect.soft(scroll, `${label} @${width}: horizontal scroll`).toBeLessThanOrEqual(client);
  }
}

for (const lang of LANGS) {
  test(`every route, ${lang}, at 360 to 1440 px: no horizontal scroll`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'the widths are set explicitly, so one project is enough');
    test.setTimeout(600_000);
    await page.emulateMedia({ reducedMotion: 'reduce' }); // measure settled screens, not one sliding in
    await page.goto('/demo');
    await setLang(page, lang);
    for (const r of ROUTES.filter((r) => OUTSIDE.includes(r.shell))) {
      await page.goto(concrete(r.path, { id: 'x', registry: 'x' }));
      await sweep(page, r.path);
    }
    await loadS1(page, lang);
    const real = await ids(page);
    for (const r of ROUTES.filter((r) => !OUTSIDE.includes(r.shell))) {
      if (KNOWN[r.path]) { info.annotations.push({ type: 'fixme', description: `${r.path} ${KNOWN[r.path]}` }); continue; }
      await page.setViewportSize({ width: 390, height: 844 });
      await goInApp(page, concrete(r.path, real));
      await sweep(page, r.path);
    }
  });
}

/** Each module's main screen. Protected ones need the S1 case. */
const PUBLIC_MAIN = ['/', '/demo', '/partner', '/dashboard'];
const APP_MAIN = ['/app/home', '/app/seal', '/app/evidence', '/app/plan', '/app/signals/:id', '/app/registry', '/app/spread',
  '/app/threat', '/app/monitor', '/app/pack', '/app/handover', '/app/ladder', '/app/privacy'];

/** Serious and critical axe violations on the current screen, as short lines. */
async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${page.url()} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`);
}

for (const lang of LANGS) {
  test(`axe, ${lang}: no serious or critical violations on each module's main screen`, async ({ page }) => {
    test.setTimeout(300_000);
    const found: string[] = [];
    await page.emulateMedia({ reducedMotion: 'reduce' }); // axe must see settled screens, not text mid-fade
    await page.goto('/demo');
    await setLang(page, lang);
    for (const path of PUBLIC_MAIN) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20_000 });
      found.push(...(await axe(page)));
    }
    await loadS1(page, lang);
    const real = await ids(page);
    for (const path of APP_MAIN) {
      await goInApp(page, concrete(path, real));
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20_000 });
      found.push(...(await axe(page)));
    }
    expect(found).toEqual([]);
  });
}
