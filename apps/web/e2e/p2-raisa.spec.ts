// p2-raisa: threat response (spec 8.2). Runs on the mobile (390) and desktop (1440) projects.
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, goInApp, loadScenario, unlock } from './helpers';

/** Reads the active case's registry through caseStore in the browser (the same store Taeen's registry screen reads). */
function registry(page: Page) {
  return page.evaluate(async () => {
    const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { caseStore } = await import(/* @vite-ignore */ path);
    return (await caseStore.listRegistry()) as { label: string; username?: string; platform: string; evidenceIds: string[] }[];
  });
}

test('S2: threat → seal threats → the account is in the registry as Survivor-reported', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's2-threat-shared-phone');
  await goInApp(page, '/app/threat');
  // B3: the seal link carries the threat source (Sara's seal page seals these as kind "message").
  await expect(page.locator('a[href="/app/seal?source=threat"]')).toBeVisible();
  const offer = page.getByTestId('registry-offer');
  await expect(offer).toHaveCount(1);
  await offer.getByRole('button').click();
  await expect(offer.getByText(/Survivor-reported|নিজে জানানো|Added|তালিকায়/).first()).toBeVisible();

  const entries = await registry(page);
  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({ label: 'survivor_reported', platform: 'whatsapp', username: '01XXXXXXXXX' });
  expect(entries[0].evidenceIds).toHaveLength(2);

  // B2 and B5: the shared phone folds the alerting steps away at the end and makes the exit large.
  await goInApp(page, '/app/threat/prevent');
  await expect(page.getByTestId('leave-now')).toBeVisible();
  await expect(page.getByTestId('later')).toBeVisible();
  await expect(page.locator('ol [data-testid="tstep-block"]')).toHaveCount(0);
  await assertNoHorizontalScroll(page);
});

test('S4: "already paid" shows "it is not your fault" and the Bangladesh Bank 16236 card', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's4-male-sextortion');
  await goInApp(page, '/app/threat');
  const card = page.getByTestId('paid-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText(/It is not your fault|এটি আপনার দোষ নয়/);
  await expect(card.locator('a[href="tel:16236"]')).toBeVisible();
  await assertNoHorizontalScroll(page);

  await goInApp(page, '/app/threat/prevent');
  await expect(page.getByTestId('tstep-dont_pay')).toBeVisible();
  await expect(page.getByTestId('tstep-bank').locator('a[href="tel:16236"]')).toBeVisible();
  await assertNoHorizontalScroll(page);
});

test('checklist progress survives a reload', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's2-threat-shared-phone');
  await goInApp(page, '/app/threat/accounts');
  await page.getByRole('button', { name: /Facebook/ }).click();
  // Tap the row, as a person does (the checkbox itself is visually hidden behind the large tick box).
  const tick = (key: string) => page.locator('label').filter({ has: page.getByTestId(`check-${key}`) }).click();
  await tick('facebook.password');
  await tick('facebook.twofactor');
  await expect(page.getByTestId('progress-facebook')).toContainText(/2|২/);
  await assertNoHorizontalScroll(page);

  await page.reload(); // a full load locks the vault by design: unlock with the demo PIN, then go back in-app
  await unlock(page);
  await goInApp(page, '/app/threat/accounts');
  await expect(page.getByTestId('progress-facebook')).toContainText(/2|২/);
  await page.getByRole('button', { name: /Facebook/ }).click();
  await expect(page.getByTestId('check-facebook.password')).toBeChecked();
  await expect(page.getByTestId('check-facebook.twofactor')).toBeChecked();
  await expect(page.getByTestId('check-facebook.sessions')).not.toBeChecked();
});

test('safety: danger lines first, and every threat screen has no horizontal scroll', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's2-threat-shared-phone');
  await goInApp(page, '/app/threat/safety');
  await expect(page.locator('a[href="tel:999"]')).toBeVisible();
  await expect(page.locator('a[href="tel:109"]')).toBeVisible();
  await assertNoHorizontalScroll(page);
});
