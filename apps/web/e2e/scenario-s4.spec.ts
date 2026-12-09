// Scenario S4 (spec 5.1): Tanvir, 24, a money demand, and he already paid once.
// "Already paid" → 16236 [12] and "it is not your fault" → the plan carries R5 and R13 → the lawyer pack prints R13 [3][4].
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

/** The fired rules of the saved plan, read through caseStore in the browser. */
function firedRules(page: Page) {
  return page.evaluate(async () => {
    const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { caseStore } = await import(/* @vite-ignore */ path);
    return ((await caseStore.getPlan())?.firedRules ?? []) as string[];
  });
}

test('S4 end to end: already paid shows 16236, the plan has R5 and R13, the lawyer pack prints the R13 line', async ({ page }) => {
  const onlyLocal = assertOnlyLocalhost(page);
  await page.goto('/app');
  await loadScenario(page, 's4-male-sextortion');

  // The threat path opens on the "already paid" answer of the seed.
  await goInApp(page, '/app/threat');
  const paid = page.getByTestId('paid-card');
  await expect(paid).toContainText(/It is not your fault|এটি আপনার দোষ নয়/);
  await expect(paid.locator('a[href="tel:16236"]')).toBeVisible();
  await assertNoHorizontalScroll(page);

  // The plan: sextortion mode (R5) and the rule for a survivor who is not a woman or child (R13).
  await expect.poll(() => firedRules(page)).toEqual(expect.arrayContaining(['R5', 'R13']));
  await goInApp(page, '/app/plan');
  await page.getByRole('button', { name: /Why am I seeing this|কেন এটি দেখছি/ }).click();
  const why = page.getByRole('dialog');
  await expect(why).toContainText('R5');
  await expect(why).toContainText('R13');
  await page.keyboard.press('Escape');

  // The lawyer pack: start from nothing chosen, as a real case does, then choose the lawyer variant.
  await page.evaluate(async () => {
    const path = '/src/core/store/index.ts';
    const { caseStore } = await import(/* @vite-ignore */ path);
    await caseStore.setExt('pack', undefined);
  });
  await goInApp(page, '/app/pack');
  await page.getByRole('radio', { name: /^(A lawyer|একজন আইনজীবী)$/ }).click();
  await page.getByRole('button', { name: /^(সব বাছুন|Select all)$/ }).click();
  await page.getByRole('button', { name: /^(প্যাকটি দেখুন|Preview the pack)$/ }).click();
  await expect(page).toHaveURL(/\/app\/pack\/print$/);
  const r13 = page.getByText(/R13/);
  await expect(r13).toContainText(/CSA s\.25|ধারা ২৫/);
  await expect(r13).toContainText(/PCA s\.8\(2\)|ধারা ৮\(২\)/);
  await expect(r13).toContainText('[3][4]');
  await assertNoHorizontalScroll(page);
  onlyLocal();
});
