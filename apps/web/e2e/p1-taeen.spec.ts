// p1-taeen: safe entry and intake. S0 to hub, wrong PIN, child path, QuickExit from S3, idle lock.
import { expect, test, type Page } from '@playwright/test';

const PIN = '246802';
const radio = (page: Page, name: RegExp) => page.getByRole('radio', { name });
const next = (page: Page) => page.getByRole('button', { name: /^(পরবর্তী|Next)$/ }).click();

/** Types a PIN on the PinPad (it accepts physical digits and Enter). */
async function typePin(page: Page, pin: string) {
  await page.getByText(/পিন|PIN/).first().waitFor();
  await page.keyboard.type(pin);
  await page.keyboard.press('Enter');
}

/** From the neutral landing to the situation screen: Open, no danger, adult, PIN chosen and confirmed. */
async function toSituation(page: Page) {
  await page.goto('/app');
  await expect(page).toHaveTitle('Notes');
  await page.getByRole('button', { name: /^(খুলুন|Open)$/ }).click();
  await radio(page, /^(না|No)$/).click(); // danger: no
  await radio(page, /^(না|No)$/).click(); // under 18: no
  await next(page);
  await expect(page).toHaveURL(/\/app\/pin$/);
  await typePin(page, PIN);
  await expect(page.getByText(/একই পিন আবার দিন|Enter the same PIN again/)).toBeVisible();
  await typePin(page, PIN);
  await expect(page.getByText(/^NT-[A-Z0-9]{4}$/)).toBeVisible(); // the case code
  await page.getByRole('button', { name: /^(এগিয়ে যান|Continue)$/ }).click();
  await expect(page).toHaveURL(/\/app\/situation$/);
}

test.beforeEach(async ({ page }) => {
  await page.route('https://www.google.com/**', (r) => r.fulfill({ body: '<title>away</title>', contentType: 'text/html' }));
});

test('S0 to the hub: Bangla by default, tap-only intake, wishes saved in order', async ({ page }) => {
  await toSituation(page);
  await page.getByRole('checkbox', { name: /নকল ছবি|fake image/ }).click();
  await next(page);
  await page.getByRole('checkbox', { name: /পুলিশে|police/ }).click();
  await page.getByRole('checkbox', { name: /সরাতে চাই|Take it down/ }).click();
  await next(page);
  await expect(page).toHaveURL(/\/app\/home$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/আপনার কেস|Your case/);
  await expect(page.getByText(/কেস কোড|Case code/)).toBeVisible();
  const triage = await page.evaluate(async () => {
    const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { caseStore } = await import(/* @vite-ignore */ path);
    return (await caseStore.getActiveCase())?.triage;
  });
  expect(triage).toMatchObject({ situations: ['fake_image'], wishes: ['police', 'remove'], helper: false });
});

test('a wrong PIN shows nothing; the right one opens the hub', async ({ page }) => {
  await toSituation(page);
  await page.reload(); // a page load locks the vault
  await expect(page).toHaveURL(/\/app\/unlock$/);
  await typePin(page, '111111');
  await expect(page.getByText(/পিনটি মেলেনি|did not work/)).toBeVisible();
  await expect(page).toHaveURL(/\/app\/unlock$/);
  await expect(page.getByText(/NT-/)).toHaveCount(0);
  await typePin(page, PIN);
  await expect(page).toHaveURL(/\/app\/home$/);
});

test('child path: shows help and stores nothing', async ({ page }) => {
  await page.goto('/app/start');
  await radio(page, /^(না|No)$/).click();
  await radio(page, /^(হ্যাঁ|Yes)$/).click();
  await next(page);
  await expect(page).toHaveURL(/\/app\/child$/);
  await expect(page.getByRole('link', { name: /১০৯৮|1098/ })).toHaveAttribute('href', 'tel:1098');
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test('QuickExit from S3; Back lands on unlock, never on the intake screen', async ({ page }) => {
  await toSituation(page);
  await page.getByRole('button', { name: /দ্রুত বের হন|Exit/ }).click();
  await expect(page).toHaveURL(/google\.com/);
  await page.goBack();
  await expect(page).toHaveURL(/\/app\/unlock$/);
});

test('T-LOCK in the browser: two idle minutes lock the vault and the guard redirects', async ({ page }) => {
  await page.clock.install();
  await toSituation(page);
  await page.clock.fastForward(121_000);
  await expect(page).toHaveURL(/\/app\/unlock$/);
});
