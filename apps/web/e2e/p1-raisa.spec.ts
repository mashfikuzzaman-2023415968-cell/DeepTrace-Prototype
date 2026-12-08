// p1-raisa: legal routing and plan (spec 8.1). Runs on the mobile (390) and desktop (1440) projects.
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, goInApp, loadScenario, unlock } from './helpers';

/** Unlocks with the demo PIN and creates a case whose every intake question was skipped. */
async function freshSkippedCase(page: Page) {
  await page.goto('/app');
  await unlock(page);
  await page.evaluate(async () => {
    const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { caseStore } = await import(/* @vite-ignore */ path);
    await caseStore.createCase('bn');
    await caseStore.updateTriage({
      situations: [], wishes: [], setting: 'none', survivorGender: 'prefer_not', helper: false, notReady: false,
      wantsCounselling: false, policeRefused: false, sharedPhone: false, hasOriginal: 'unknown',
    });
  });
}

test('S1: the plan shows 4 steps and the R10 banner, and the "why" sheet opens', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, '/app/plan');
  const steps = page.locator('ol [data-testid^="step-"]');
  await expect(steps).toHaveCount(4);
  await expect(steps.first()).toHaveAttribute('data-testid', 'step-platform_report');
  await expect(page.getByTestId('r10-banner')).toBeVisible();
  await page.getByRole('button', { name: /Why am I seeing this|কেন এটি দেখছি/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('R10');
  await assertNoHorizontalScroll(page);
});

test('a fresh case with every question skipped still gets seal_evidence and helplines', async ({ page }) => {
  await freshSkippedCase(page);
  await goInApp(page, '/app/plan');
  await expect(page.getByTestId('step-seal_evidence')).toBeVisible();
  await expect(page.getByTestId('step-helplines')).toBeVisible();
  await expect(page.getByTestId('r10-banner')).toHaveCount(0);
});

test('the family card has a print button', async ({ page }) => {
  await freshSkippedCase(page);
  await goInApp(page, '/app/family-card');
  await expect(page.getByTestId('family-card')).toContainText('অপরাধ হতে পারে');
  await expect(page.getByRole('button', { name: /Print|প্রিন্ট/ })).toBeVisible();
});

test('services: legal aid 16699 is callable, name-only entries say so, no horizontal scroll', async ({ page }) => {
  await freshSkippedCase(page);
  await goInApp(page, '/app/services');
  await expect(page.getByTestId('service-nlaso').locator('a[href="tel:16699"]')).toBeVisible();
  await expect(page.getByTestId('service-amader-kotha').locator('a[href^="tel:"]')).toHaveCount(0);
  await assertNoHorizontalScroll(page);
});
