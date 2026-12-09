// p3-salwa: the presenter launcher (/demo) and the institution dashboard (/dashboard), on both viewports.
// /demo: Load S1, then every beat step of spec 10.3 lands on its route, without the dev-only window.__dt.
// /dashboard: the k-banner is shown and no group under 10 ever appears.
import { expect, test } from '@playwright/test';
import en from '../src/modules/dashboard/i18n/en.json' with { type: 'json' };
import { assertNoHorizontalScroll, assertOnlyLocalhost } from './helpers';

/** Where each beat step must land (the beat strip's data-step ids). */
const TARGETS: [string, RegExp][] = [
  ['b1-0', /\/app$/],
  ['b2-0', /\/app\/threat$/],
  ['b3-0', /\/app\/spread\/link$/],
  ['b4-0', /\/app\/signals\/[0-9a-f-]{36}$/],
  ['b5-0', /\/app\/plan$/],
  ['b5-1', /\/app\/plan$/],
  ['b6-0', /\/app\/pack\/print$/],
  ['b7-0', /\/app\/ladder$/],
  ['b7-1', /\/app\/monitor$/], // the same S1 case, still unlocked
];

test('/demo: Load S1 opens its home; every beat step lands on its route', async ({ page }) => {
  const local = assertOnlyLocalhost(page);
  await page.goto('/demo');
  await expect(page.locator('[data-beat]')).toHaveCount(7);
  await assertNoHorizontalScroll(page);

  await page.locator('[data-scenario="s1-fake-page"]').getByRole('button').click();
  await expect(page).toHaveURL(/\/app\/home$/);

  for (const [step, url] of TARGETS) {
    await page.goBack(); // client-side: the launcher again, the session as it was
    await expect(page).toHaveURL(/\/demo$/);
    await page.locator(`[data-step="${step}"]`).click();
    await expect(page, step).toHaveURL(url, { timeout: 15_000 });
  }
  // The "then" step kept S1: the monitor screen opened unlocked, not the PIN screen.
  await expect(page).not.toHaveURL(/unlock/);
  local();
});

test('/dashboard: the k-banner is shown and no group under 10 appears', async ({ page }) => {
  const local = assertOnlyLocalhost(page);
  await page.goto('/dashboard');
  await expect(page.locator('[data-k-banner]')).toHaveText(en.kBanner);
  const groups = page.locator('[data-group]');
  await expect(groups.first()).toBeVisible();
  await expect(page.locator('[data-group="money_demand:closed_by_survivor"]')).toHaveCount(0); // the seeded 7
  for (const n of await groups.locator('td:last-child').allTextContents()) expect(Number(n)).toBeGreaterThanOrEqual(10);
  await expect(page.locator('[data-bar]').first()).toBeVisible();
  await assertNoHorizontalScroll(page);
  local();
});
