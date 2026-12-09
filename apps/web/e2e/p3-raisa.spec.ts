// p3-raisa: escalation ladder and privacy controls (spec 8.3). Runs on the mobile (390) and desktop (1440) projects.
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, goInApp, loadScenario } from './helpers';

/** Runs a caseStore call in the browser (the same store every module reads). */
function store<T>(page: Page, fn: string) {
  return page.evaluate(async (f) => {
    const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { caseStore } = await import(/* @vite-ignore */ path);
    return (caseStore as Record<string, () => Promise<unknown>>)[f]();
  }, fn) as Promise<T>;
}

test('S5: step 3 is escalated (police refused) and step 4, the s.40 route, is offered', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's5-police-refuse');
  await goInApp(page, '/app/ladder');
  await expect(page.getByTestId('ladder-pcsw_complaint')).toContainText(/Moved to the next step|পরের ধাপে গেছে/);
  const step4 = page.getByTestId('ladder-s40_tribunal');
  await expect(step4).toContainText(/Your next step|আপনার পরের ধাপ/);
  await expect(step4.locator('a[href="/app/law/csa-40"]')).toBeVisible();
  await expect(step4.locator('a[href="tel:16699"]')).toBeVisible();
  await expect(page.getByText(/not legal deadlines|আইনের কোনো সময়সীমা নয়/)).toBeVisible();

  // Check-ins: four, scheduled, simulated, nothing about the case.
  const ins = await store<{ label: string; state: string; simulated: boolean }[]>(page, 'listCheckIns');
  expect(ins.map((i) => i.label)).toEqual(['24h', '72h', '7d', '14d']);
  expect(ins.every((i) => i.state === 'scheduled' && i.simulated)).toBe(true);

  // Demo beat 7: the simulated partner reply appears on the escalated step, badged.
  await page.getByRole('button', { name: /Simulate partner reply|অংশীদারের উত্তর দেখান/ }).click();
  await expect(page.getByTestId('ladder-pcsw_complaint').getByTestId('partner-reply')).toContainText('DEMO-0412');
  await assertNoHorizontalScroll(page);
});

test('"Police refused?" escalates step 3, sets R7 and opens the authorisation', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, '/app/ladder');
  await page.getByTestId('ladder-pcsw_complaint').getByRole('button', { name: /Police refused|পুলিশ অভিযোগ নেয়নি/ }).click();
  await page.getByRole('button', { name: /Yes, they refused|হ্যাঁ, নেয়নি/ }).click();
  await expect(page).toHaveURL(/\/app\/authorisation$/);
  const ladder = await store<{ id: string; status: string; note?: string }[]>(page, 'getLadder');
  expect(ladder.find((s) => s.id === 'pcsw_complaint')).toMatchObject({ status: 'escalated', note: 'police_refused' });
  const kase = await store<{ triage: { policeRefused: boolean } }>(page, 'getActiveCase');
  expect(kase.triage.policeRefused).toBe(true);
});

test('"How in control do you feel now?" is saved as controlAfter, beside controlBefore', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's5-police-refuse');
  await goInApp(page, '/app/ladder');
  await page.getByRole('radio', { name: /^(4|৪)$/ }).click();
  await expect.poll(async () => (await store<{ controlAfter?: number }>(page, 'getActiveCase')).controlAfter).toBe(4);
  await expect(page.getByTestId('control')).toContainText(/4|৪/);
  await assertNoHorizontalScroll(page);
});

test('privacy: three layers, then Delete everything (typed) returns to the neutral /app with an empty store', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, '/app/home');
  await goInApp(page, '/app/privacy');
  for (const l of ['layer-phone', 'layer-server', 'layer-never']) await expect(page.getByTestId(l)).toBeVisible();
  await assertNoHorizontalScroll(page);

  const button = page.getByRole('button', { name: /^(Delete everything|সব মুছে ফেলুন)$/ });
  await expect(button).toBeDisabled(); // nothing pre-filled: the word must be typed
  await page.getByTestId('delete-word').fill('DEL');
  await expect(button).toBeDisabled();
  await page.getByTestId('delete-word').fill('DELETE');
  await button.click();

  await expect(page).toHaveURL(/\/app$/);
  const empty = await page.evaluate(async () => {
    const path = '/src/core/store/db.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { db } = await import(/* @vite-ignore */ path);
    const counts = await Promise.all(db.tables.map((t: { count: () => Promise<number> }) => t.count()));
    return { tables: counts.length, rows: counts.reduce((a: number, b: number) => a + b, 0), storage: localStorage.length };
  });
  expect(empty).toEqual({ tables: 14, rows: 0, storage: 0 });

  await page.goBack(); // history was replaced: Back never lands on the deleted case's privacy screen
  await expect(page).not.toHaveURL(/\/app\/privacy$/);
});
