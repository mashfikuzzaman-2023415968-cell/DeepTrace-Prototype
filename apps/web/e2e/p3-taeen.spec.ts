// p3-taeen: the evidence pack (demo beat 6). Nothing is preselected; the print page has the blank s.65B(4) page,
// the watermark with the case code, and no picture of any kind.
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

/** Forgets the scenario's demo choice, so the page starts like a real case: nothing chosen. */
const forgetChoice = (page: Page) => page.evaluate(async () => {
  const path = '/src/core/store/index.ts';
  const { caseStore } = await import(/* @vite-ignore */ path);
  await caseStore.setExt('pack', undefined);
});

test('S1: choose items, preview, and the print page is honest and has no pictures', async ({ page }) => {
  const check = assertOnlyLocalhost(page);
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await forgetChoice(page);
  await goInApp(page, '/app/pack');

  const preview = page.getByRole('button', { name: /^(প্যাকটি দেখুন|Preview the pack)$/ });
  await expect(preview).toBeDisabled(); // nothing chosen until the person chooses
  await page.getByRole('button', { name: /^(সব বাছুন|Select all)$/ }).click();
  await preview.click();

  await expect(page).toHaveURL(/\/app\/pack\/print$/);
  const cert = page.getByTestId('pack-certificate');
  await expect(cert.getByRole('heading')).toContainText(/৬৫খ\(৪\)|s\.65B\(4\)/);
  await expect(cert).toContainText(/৮৮ক|s\.88A/);
  const code = await page.evaluate(async () => {
    const path = '/src/core/store/index.ts';
    const { caseStore } = await import(/* @vite-ignore */ path);
    return (await caseStore.getActiveCase()).code as string;
  });
  await expect(page.getByTestId('pack-watermark')).toContainText(code);
  await expect(page.getByText(/^(SHA-256)$/).first()).toBeVisible();

  // No picture of any kind: no blob or data image, and no <img> at all in the pack.
  expect(await page.locator('main img').count()).toBe(0);
  expect(await page.content()).not.toMatch(/blob:|data:image/);
  await assertNoHorizontalScroll(page);
  check();
});

test('the print page without a choice goes back to choosing', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await forgetChoice(page);
  await goInApp(page, '/app/pack/print');
  await expect(page).toHaveURL(/\/app\/pack$/);
});

test('demo beat 6: a loaded scenario opens the print page straight away', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, '/app/pack/print');
  await expect(page.getByTestId('pack-certificate')).toBeVisible();
  await expect(page).toHaveURL(/\/app\/pack\/print$/);
});
