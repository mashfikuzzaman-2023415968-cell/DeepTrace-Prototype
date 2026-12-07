// p0-raisa (spec 8): the Gallery at 360 and 1440 px shows no horizontal scroll in both languages, every button is
// at least 44 px tall, and the language toggle flips html[lang]. The Gallery route comes from the spine (p0-taeen):
// until it is merged these tests skip with a reason.
import { expect, test, type Page } from '@playwright/test';

const WIDTHS = [360, 1440];

// Browser globals used inside page.evaluate; declared here (module scope) so the spec compiles without the DOM lib.
type El = { offsetParent: unknown; textContent: string | null; getAttribute(n: string): string | null; getBoundingClientRect(): { height: number } };
declare const document: { documentElement: { scrollWidth: number }; querySelectorAll(sel: string): Iterable<El> };
declare const window: { innerWidth: number };
declare const localStorage: { getItem(k: string): string | null };

/** Opens the Gallery, or skips when the spine's router does not serve it yet. */
async function openGallery(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/__gallery');
  const toggle = page.getByRole('group', { name: /^(Language|ভাষা)$/ });
  const served = await toggle.waitFor({ timeout: 10_000 }).then(() => true, () => false);
  test.skip(!served, '/__gallery is not served yet (needs the p0-taeen router)');
  return toggle;
}

for (const width of WIDTHS) {
  test(`gallery at ${width}px: no horizontal scroll and 44 px buttons in bn and en`, async ({ page }) => {
    const toggle = await openGallery(page, width);
    for (const [lang, name] of [['bn', 'বাংলা'], ['en', 'English']] as const) {
      await toggle.getByRole('button', { name }).click();
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(scrollWidth, `${lang} at ${width}px`).toBeLessThanOrEqual(innerWidth);
      const short = await page.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter((b) => b.offsetParent !== null && b.getBoundingClientRect().height < 44)
          .map((b) => b.textContent?.trim() || b.getAttribute('aria-label')),
      );
      expect(short, `buttons under 44 px (${lang})`).toEqual([]);
    }
  });
}

test('the language toggle flips html[lang] and is remembered', async ({ page }) => {
  const toggle = await openGallery(page, 390);
  await toggle.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await toggle.getByRole('button', { name: 'বাংলা' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  expect(await page.evaluate(() => localStorage.getItem('dt.lang'))).toBe('bn');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
});
