// p1-salwa: the public homepage and /help, at 390 and 1440 px (both projects), in both languages.
import { expect, test } from '@playwright/test';
import { SECTION_IDS } from '../src/modules/home/content';
import bn from '../src/modules/home/i18n/bn.json' with { type: 'json' };
import en from '../src/modules/home/i18n/en.json' with { type: 'json' };
import { assertNoHorizontalScroll, assertOnlyLocalhost, setLang } from './helpers';

test('all 13 sections, no horizontal scroll in en and bn, only localhost', async ({ page }) => {
  const local = assertOnlyLocalhost(page);
  await page.goto('/');
  await expect(page.locator('[data-section="footer"]')).toHaveCount(1); // the page chunk loads lazily
  const ids = await page.locator('[data-section]').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
  expect(ids).toEqual([...SECTION_IDS]);
  await assertNoHorizontalScroll(page);
  await setLang(page, 'bn');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(bn.hero.title);
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  await assertNoHorizontalScroll(page);
  local();
});

test('the language toggle swaps the h1 and html[lang]', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.hero.title);
  const phone = page.viewportSize()!.width < 430; // below `sm` the toggle lives in the menu sheet
  if (phone) await page.getByRole('button', { name: en.nav.menu }).click();
  await page.getByRole('button', { name: 'বাংলা' }).locator('visible=true').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  if (phone) await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(bn.hero.title);
});

test('Start privately lands on /app, titled Notes', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hero').getByRole('link', { name: en.nav.start }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page).toHaveTitle('Notes');
});

test('/help puts 999 first and has no horizontal scroll', async ({ page }) => {
  await page.goto('/help');
  await expect(page.getByText(en.help.danger)).toBeVisible();
  await expect(page.locator('main a[href^="tel:"]').first()).toHaveAttribute('href', 'tel:999');
  await assertNoHorizontalScroll(page);
});
