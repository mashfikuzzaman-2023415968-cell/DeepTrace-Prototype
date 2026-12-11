// p0-taeen: the spine. Neutral title, QuickExit, Back after QuickExit, every route renders (placeholder or real page).
import { expect, test, type Page } from '@playwright/test';
import { ROUTES } from '../src/core/routes';
import { goInApp, unlock } from './helpers';

const OPEN = ['/app', '/app/start', '/app/danger', '/app/age', '/app/child', '/app/pin', '/app/unlock'];
const isProtected = (r: (typeof ROUTES)[number]) => (r.shell === 'app' || r.shell === 'print') && !OPEN.includes(r.path);
const concrete = (p: string) => p.replace(/\/:\w+\?$/, '').replace(/:\w+/g, 'x');
/** A route has rendered: its page heading is on screen (a placeholder until the owning phase replaces it). */
const rendered = (page: Page) => expect(page.getByRole('heading', { level: 1 }).first(), page.url()).toHaveText(/\S/, { timeout: 15_000 }); // heavy lazy pages (the seal model) on a cold dev server

test.beforeEach(async ({ page }) => {
  // QuickExit leaves for a search page; answer it locally so the test never touches the internet.
  await page.route('https://www.google.com/**', (r) => r.fulfill({ body: '<title>away</title>', contentType: 'text/html' }));
});

test('/ and /app load; the app tab is titled Notes and shows QuickExit', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/DeepTrace$/); // each public page is titled "<page> · DeepTrace"
  await page.goto('/app');
  await expect(page).toHaveTitle('Notes');
  await expect(page.getByRole('button', { name: /Exit|বের/ })).toBeVisible();
});

for (const [first, second] of [['/app/age', '/app/start'], ['/app/start', '/app/pin']]) {
  test(`QuickExit from ${second}: leaves, clears sessionStorage, Back never lands on an intake screen`, async ({ page }) => {
    await page.goto(first);
    await page.goto(second);
    await page.evaluate(() => sessionStorage.setItem('probe', '1'));
    await page.getByRole('button', { name: /Exit|বের/ }).click();
    await expect(page).toHaveURL(/google\.com/);
    await page.goBack();
    await expect(page).toHaveURL(/\/app(\/unlock)?$/); // no PIN yet: /app; with a PIN: /app/unlock
    expect(await page.evaluate(() => sessionStorage.getItem('probe'))).toBeNull();
  });
}

test('a locked visitor to a protected or print page lands on /app (no PIN yet)', async ({ page }) => {
  for (const path of ['/app/home', '/app/evidence/x', '/app/pack/print']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/app$/);
  }
});

test('Esc twice exits', async ({ page }) => {
  await page.goto('/app/start');
  await rendered(page); // listeners are attached once the page has rendered
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/google\.com/);
});

test('every route renders', async ({ page }) => {
  test.setTimeout(180_000); // 44 routes on a cold dev server need about 60 s on their own (#43)
  for (const r of ROUTES.filter((r) => !isProtected(r))) {
    await page.goto(concrete(r.path));
    await rendered(page);
  }
  await page.goto('/app');
  const vault = await unlock(page).then(() => true, () => false);
  test.skip(!vault, 'protected routes need the vault (p0-sara) to unlock');
  await page.evaluate(async () => { // unlocked always means a case exists (the PIN screen creates it)
    const path = '/src/core/store/index.ts';
    const { caseStore } = await import(/* @vite-ignore */ path);
    if (!(await caseStore.getActiveCase())) await caseStore.createCase('bn');
  });
  for (const r of ROUTES.filter(isProtected)) {
    await goInApp(page, concrete(r.path));
    await expect(page).toHaveURL(new RegExp(`${concrete(r.path)}$`));
    await rendered(page);
  }
});
