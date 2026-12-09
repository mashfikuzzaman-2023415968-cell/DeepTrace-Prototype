// p2-sara (spec 5.3, 8.2, 9.1): demo beat 3 at both viewports. S5: paste the three public Telegram links, find related
// posts in the case's channels only, add the Facebook page by hand. The map must have exactly 5 nodes and 4 edges with
// the right labels, demo_city_updates/1311 found by its pHash, and demo_night_feed/58 never (T-ANCHOR: nothing is
// crawled outside the case's channels). Only localhost is ever contacted.
import { existsSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

const TG_FIELD = /^(পাবলিক টেলিগ্রাম লিংক|Public Telegram link)/;
const LOOKUP = /^(খুঁজে দেখুন|Look it up)$/;
const SEAL = /^(লিংকটি সিল করে ম্যাপে যোগ করুন|Seal this link and add it to the map)$/;
const ON_MAP = /ম্যাপে আছে|On the map/;
const RELATED = /^(এই কেসের চ্যানেলগুলোতে সম্পর্কিত পোস্ট খুঁজুন|Find related posts in the channels linked to this case)$/;
const ADDED_ONE = /(1|১)টি নতুন পোস্ট ম্যাপে যোগ হয়েছে|1 new post added to the map/;
const MANUAL_FIELD = /^(লিংক|Link)$/;
const MANUAL_ADD = /^(ম্যাপে যোগ করুন|Add to the map)$/;
const SEE_MAP = /^(ম্যাপ দেখুন|See the map)$/;
const LEGEND = /^(রেখাগুলোর অর্থ|What the lines mean)$/;

const MAP_VIEW = 'src/modules/spread/components/MapView.tsx'; // Playwright runs in apps/web
const LINKS = ['https://t.me/demo_dhaka_gossip/412', 'https://t.me/demo_campus_talk/77', 'https://t.me/demo_city_updates/1305'];

/** Pastes one public post link, looks it up, and seals it onto the map. */
async function pasteAndSeal(page: Page, url: string) {
  await page.getByLabel(TG_FIELD).fill(url);
  await page.getByRole('button', { name: LOOKUP }).click();
  await page.getByRole('button', { name: SEAL }).click();
  await expect(page.getByText(ON_MAP)).toBeVisible();
}

test('beat 3: three links, related posts and a link by hand make the 5-node map', async ({ page }) => {
  const offsite = assertOnlyLocalhost(page);
  // Dev server only: the first import of the lazy map makes Vite optimise @xyflow/react and reload the page, which
  // locks the vault mid-flow. Import it once up front so any reload happens before the scenario is loaded.
  // The import itself may die with the reload (that is the point), so its error is ignored; the path is checked here.
  expect(existsSync(MAP_VIEW), 'the warm-up imports the real map module').toBe(true);
  await page.goto('/app');
  await page.evaluate((p) => import(/* @vite-ignore */ p), '/src/modules/spread/components/MapView.tsx').catch(() => {});
  await page.waitForLoadState('load');
  await page.goto('/app');
  await loadScenario(page, 's5-police-refuse');
  await goInApp(page, '/app/spread/link');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });

  for (const url of LINKS) await pasteAndSeal(page, url);
  await page.getByRole('button', { name: RELATED }).click();
  await expect(page.getByRole('status').filter({ hasText: ADDED_ONE })).toBeVisible();

  await page.getByLabel(MANUAL_FIELD).fill('https://facebook.com/fake.page.demo');
  await page.getByRole('button', { name: MANUAL_ADD }).click();
  await expect(page.getByRole('status').filter({ hasText: /^(ম্যাপে যোগ হয়েছে।|Added to the map\.)$/ })).toBeVisible();
  await assertNoHorizontalScroll(page);

  await page.getByRole('button', { name: SEE_MAP }).click();
  const nodes = page.getByTestId('map-node');
  await expect(nodes).toHaveCount(5, { timeout: 20_000 });
  const edges = page.getByTestId('map-edge');
  await expect(edges).toHaveCount(4);
  await expect(page.locator('[data-testid=map-edge][data-label=observed_forward]')).toHaveCount(2);
  await expect(page.locator('[data-testid=map-edge][data-label=matching_copy]')).toHaveCount(1);
  await expect(page.locator('[data-testid=map-edge][data-label=survivor_reported]')).toHaveCount(1);
  await expect(page.locator('[data-testid=map-node][data-label="demo_city_updates/1311"]')).toHaveCount(1);
  await expect(page.locator('[data-testid=map-node][data-label*="demo_night_feed"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: LEGEND })).toBeVisible();

  // Readable on the phone without zooming: every node card lies inside the viewport's width.
  const width = page.viewportSize()!.width;
  for (const box of await nodes.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))) {
    expect(box.left, 'node inside the screen').toBeGreaterThanOrEqual(0);
    expect(box.right, 'node inside the screen').toBeLessThanOrEqual(width);
  }
  await assertNoHorizontalScroll(page);
  offsite();
});
