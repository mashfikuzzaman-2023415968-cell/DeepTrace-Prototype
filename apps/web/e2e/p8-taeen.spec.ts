// p8-taeen (CP-16): Exposure intelligence, the judge sequence on the demo case DEMO-UTEI-001. Open the demo case, run a
// check across the approved sources with live progress, accept a possible copy (it also joins the local case map), see
// it on the Exposure Map, follow its status. The demo case lives on the server, so the full flow runs once (desktop);
// the phone checks the entry screen without touching the shared demo case.
import { expect, test } from '@playwright/test';
import { assertNoHorizontalScroll, assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario, setLang } from './helpers';

const BANNED = /\b(fake|real|authentic|abusive|perpetrator|victim)\b|original source|\d\s?%/i;

test.beforeEach(async ({ page }) => {
  assertOnlyLocalhost(page);
  assertNoImageUpload(page);
  await page.goto('/app');
  await setLang(page, 'en');
  await loadScenario(page, 's1-fake-page');
});

test('exposure: the entry screen is honest and fits a phone', async ({ page }) => {
  await goInApp(page, '/app/exposure');
  await expect(page.getByTestId('exposure-honesty')).toContainText('never searches the whole internet');
  await expect(page.getByTestId('open-demo')).toBeVisible();
  await assertNoHorizontalScroll(page);
});

test('exposure: demo case, check with progress, review, map, status', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one run on the shared server-side demo case');
  test.setTimeout(120_000);
  await goInApp(page, '/app/exposure');
  await page.getByTestId('open-demo').click();
  await expect(page.getByTestId('metric-accepted')).toContainText('5');

  await page.getByRole('tab', { name: 'Find' }).click();
  await page.getByTestId('scan-start').click();
  await expect(page.getByTestId('scan-progress')).toBeVisible();
  await expect(page.getByTestId('scan-progress').getByText('Running', { exact: false }).first()).toBeVisible(); // live, source by source
  await expect(page.getByTestId('scan-status')).toHaveAttribute('data-status', 'COMPLETED', { timeout: 60_000 });
  await expect(page.getByTestId('scan-progress')).toContainText('the site asks robots not to open these pages');
  await expect(page.getByTestId('candidate').first()).toBeVisible();
  const before = await page.getByTestId('candidate').count();
  await page.getByTestId('accept').first().click();
  await expect(page.getByTestId('candidate')).toHaveCount(before - 1);

  await page.getByRole('tab', { name: 'Map' }).click();
  await expect(page.getByTestId('exposure-map')).toBeVisible();
  await expect(page.getByTestId('exp-node').first()).toBeVisible();
  expect(await page.locator('main').innerText()).not.toMatch(BANNED);

  await page.getByTestId('exp-node').first().click();
  await page.getByRole('button', { name: 'Open details' }).click();
  await expect(page).toHaveURL(/\/app\/exposure\/occurrence\//);
  await page.getByTestId('recheck').click();
  await expect(page.getByTestId('status-history').locator('li')).not.toHaveCount(0);
  await assertNoHorizontalScroll(page);
});
