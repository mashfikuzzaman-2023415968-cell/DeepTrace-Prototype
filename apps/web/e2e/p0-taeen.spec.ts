// p0-taeen: the spine. Neutral title, QuickExit, Back after QuickExit, every placeholder renders.
import { expect, test, type Page } from '@playwright/test';
import { ROUTES } from '../src/core/routes';
import { goInApp, unlock } from './helpers';

const OPEN = ['/app', '/app/start', '/app/danger', '/app/age', '/app/child', '/app/pin', '/app/unlock'];
const isProtected = (r: (typeof ROUTES)[number]) => (r.shell === 'app' || r.shell === 'print') && !OPEN.includes(r.path);
const concrete = (p: string) => p.replace(/\/:\w+\?$/, '').replace(/:\w+/g, 'x');
const placeholder = (page: Page) => expect(page.getByRole('heading', { level: 1 })).toHaveText(/আসছে|Coming in phase/);

test.beforeEach(async ({ page }) => {
  // QuickExit leaves for a search page; answer it locally so the test never touches the internet.
  await page.route('https://www.google.com/**', (r) => r.fulfill({ body: '<title>away</title>', contentType: 'text/html' }));
});

test('/ and /app load; the app tab is titled Notes and shows QuickExit', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('DeepTrace');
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
  await placeholder(page); // listeners are attached once the page has rendered
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/google\.com/);
});

test('every placeholder route renders', async ({ page }) => {
  for (const r of ROUTES.filter((r) => !isProtected(r))) {
    await page.goto(concrete(r.path));
    await placeholder(page);
  }
  await page.goto('/app');
  const vault = await unlock(page).then(() => true, () => false);
  test.skip(!vault, 'protected routes need the vault (p0-sara) to unlock');
  for (const r of ROUTES.filter(isProtected)) {
    await goInApp(page, concrete(r.path));
    await expect(page).toHaveURL(new RegExp(`${concrete(r.path)}$`));
    await placeholder(page);
  }
});
