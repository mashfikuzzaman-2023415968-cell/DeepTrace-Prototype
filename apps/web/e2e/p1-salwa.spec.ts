// The public product at 390 and 1440 px (both projects), in both languages: six real pages with their own titles and
// active nav item, direct loads, back and forward, the language switch, Start privately and Exit, and /help.
import { expect, test } from '@playwright/test';
import { PAGES } from '../src/modules/home/content';
import bn from '../src/modules/home/i18n/bn.json' with { type: 'json' };
import en from '../src/modules/home/i18n/en.json' with { type: 'json' };
import { assertNoHorizontalScroll, assertOnlyLocalhost, setLang } from './helpers';

const phoneish = (w: number) => w < 1024; // below `lg` the page links live in the menu sheet

test('every page loads directly with its title, active link and no horizontal scroll, in en and bn', async ({ page }) => {
  const local = assertOnlyLocalhost(page);
  const nav = phoneish(page.viewportSize()!.width);
  for (const lang of ['en', 'bn'] as const) {
    const s = lang === 'en' ? en : bn;
    const titles = new Set<string>();
    for (const p of PAGES) {
      await page.goto(p.path);
      if (lang === 'bn' && p.id === 'overview') await setLang(page, 'bn');
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page).toHaveTitle(/ · DeepTrace$/);
      titles.add(await page.title());
      if (nav) await page.getByRole('button', { name: s.nav.menu }).click();
      await expect(page.locator(`a[data-nav="${p.id}"]`).locator('visible=true')).toHaveAttribute('aria-current', 'page');
      if (nav) await page.keyboard.press('Escape');
      await assertNoHorizontalScroll(page);
    }
    expect(titles.size, 'each page has its own title').toBe(PAGES.length);
  }
  local();
});

test('the nav moves between pages, and back and forward work', async ({ page }) => {
  await page.goto('/');
  const nav = phoneish(page.viewportSize()!.width);
  const go = async (id: string) => {
    if (nav) await page.getByRole('button', { name: en.nav.menu }).click();
    await page.locator(`a[data-nav="${id}"]`).locator('visible=true').click();
  };
  await go('law');
  await expect(page).toHaveURL(/\/law$/);
  await go('faq');
  await expect(page).toHaveURL(/\/faq$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/law$/);
  await expect(page.locator('h1')).toHaveText(en.page.law.title);
  await page.goForward();
  await expect(page.locator('h1')).toHaveText(en.page.faq.title);
});

test('the language toggle swaps the h1 and html[lang]', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.hero.title);
  const phone = page.viewportSize()!.width < 768; // below `md` the toggle lives in the menu sheet
  if (phone) await page.getByRole('button', { name: en.nav.menu }).click();
  await page.getByRole('button', { name: 'বাংলা' }).locator('visible=true').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  if (phone) await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(bn.hero.title);
});

test('Start privately lands on /app, titled Notes', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-section="hero"]').getByRole('link', { name: en.nav.start }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page).toHaveTitle('Notes');
});

test('the law search filters the cards and says when nothing matches', async ({ page }) => {
  await page.goto('/law');
  const cards = page.locator('[data-card]');
  await expect(cards.first()).toBeVisible(); // the page chunk loads lazily
  const total = await cards.count();
  expect(total).toBeGreaterThan(1);
  await page.getByLabel(en.page.law.search).fill('tribunal');
  await expect.poll(() => cards.count()).toBeLessThan(total);
  await page.getByLabel(en.page.law.search).fill('zzzz');
  await expect(cards).toHaveCount(0);
  await expect(page.getByText(/No card matches/)).toBeVisible();
});

test('Exit in the public top bar leaves for a neutral page', async ({ page }) => {
  await page.route(/google\.com/, (r) => r.fulfill({ body: 'away' }));
  await page.goto('/institutions');
  await page.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(page).toHaveURL(/google\.com/);
});

test('/help puts 999 first and has no horizontal scroll', async ({ page }) => {
  await page.goto('/help');
  await expect(page.getByText(en.help.danger)).toBeVisible();
  await expect(page.locator('main a[href^="tel:"]').first()).toHaveAttribute('href', 'tel:999');
  await assertNoHorizontalScroll(page);
});
