// p4-sara (spec 5.1, 5.3, 8.4, 10.3): journey S5, Joya, at both viewports. Demo beat 3 as data (three public links,
// related posts in the case's channels only, a link by hand: exactly 5 nodes and 4 labelled edges, 1311 found by its
// pHash, night_feed/58 never), then beat 5 (the plan has the no-mediation banner and the s.40 route because the
// police refused, rule R7), the written authorisation for her caseworker (R12), and the hand-over to PCSW with the
// partner's acknowledgement in a second tab. No request from either tab carries an image or leaves localhost.
import { existsSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

// Beat 3 (spread)
const TG_FIELD = /^(পাবলিক টেলিগ্রাম লিংক|Public Telegram link)/;
const LOOKUP = /^(খুঁজে দেখুন|Look it up)$/;
const SEAL = /^(লিংকটি সিল করে ম্যাপে যোগ করুন|Seal this link and add it to the map)$/;
const ON_MAP = /ম্যাপে আছে|On the map/;
const RELATED = /^(এই কেসের চ্যানেলগুলোতে সম্পর্কিত পোস্ট খুঁজুন|Find related posts in the channels linked to this case)$/;
const ADDED_ONE = /(1|১)টি নতুন পোস্ট ম্যাপে যোগ হয়েছে|1 new post added to the map/;
const MANUAL_FIELD = /^(লিংক|Link)$/;
const MANUAL_ADD = /^(ম্যাপে যোগ করুন|Add to the map)$/;
const MANUAL_DONE = /^(ম্যাপে যোগ হয়েছে।|Added to the map\.)$/;
const SEE_MAP = /^(ম্যাপ দেখুন|See the map)$/;
const LINKS = ['https://t.me/demo_dhaka_gossip/412', 'https://t.me/demo_campus_talk/77', 'https://t.me/demo_city_updates/1305'];
const FACEBOOK = 'https://facebook.com/fake.page.demo';
const MAP_VIEW = 'src/modules/spread/components/MapView.tsx'; // Playwright runs in apps/web

// Beat 5 and the authorisation (legal, Raisa's module: read only)
const S5_STEPS = ['platform_report', 'pcsw_pack', 's40_route', 'family_card', 'authorisation']; // spec 5.1
const S40_TITLE = /সাইবার ট্রাইব্যুনাল|Cyber Tribunal/;
const DO_IT = /^(আমার হয়ে করুন|Do it for me)$/;
const AUTH_TITLE = /^(লিখিত অনুমতিপত্র \(সাইবার সুরক্ষা আইন, ধারা ৪০\)|Written authorisation \(CSA s\.40\))$/;

// The hand-over (partner)
const PCSW = /^(পিসিএসডব্লিউ|PCSW)$/;
const H72 = /^(৭২ ঘণ্টা|72 hours)$/;
const SEND = /^(পাঠান|Send)$/;
const WAITING = /অংশীদারের উত্তরের অপেক্ষায়|Waiting for partner/;
const BY_FIELD = /^(আপনার নামের প্রথম অংশ বা পদ|Your first name or role)/;
const ACK = /^(পেয়েছি জানান|Acknowledge)$/;
const WITHDRAW = /^(ফিরিয়ে নিন|Withdraw)$/;

/** Watches a page for image uploads and off-site requests; returns one function that checks both. */
function watch(page: Page) {
  const noImage = assertNoImageUpload(page);
  const local = assertOnlyLocalhost(page);
  return () => { noImage(); local(); };
}

/** Pastes one public post link, looks it up, and seals it onto the map. */
async function pasteAndSeal(page: Page, url: string) {
  await page.getByLabel(TG_FIELD).fill(url);
  await page.getByRole('button', { name: LOOKUP }).click();
  await page.getByRole('button', { name: SEAL }).click();
  await expect(page.getByText(ON_MAP)).toBeVisible();
}

test('S5: the map of the spread, the s.40 route, the authorisation and a hand-over to PCSW', async ({ page, context }) => {
  test.setTimeout(120_000); // one journey across four modules
  const checkSurvivor = watch(page);

  // Dev server only: the first import of the lazy map makes Vite optimise @xyflow/react and reload the page, which
  // would lock the vault mid-journey. Import it once before the scenario is loaded (its error is the reload itself).
  expect(existsSync(MAP_VIEW), 'the warm-up imports the real map module').toBe(true);
  await page.goto('/app');
  await page.evaluate((p) => import(/* @vite-ignore */ p), '/' + MAP_VIEW).catch(() => {});
  await page.waitForLoadState('load');
  await page.goto('/app');
  await loadScenario(page, 's5-police-refuse');

  // Beat 3: the caseworker pastes the three links, finds related posts, and adds the Facebook page by hand.
  await goInApp(page, '/app/spread/link');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  for (const url of LINKS) await pasteAndSeal(page, url);
  await page.getByRole('button', { name: RELATED }).click();
  await expect(page.getByRole('status').filter({ hasText: ADDED_ONE })).toBeVisible();
  await page.getByLabel(MANUAL_FIELD).fill(FACEBOOK);
  await page.getByRole('button', { name: MANUAL_ADD }).click();
  await expect(page.getByRole('status').filter({ hasText: MANUAL_DONE })).toBeVisible();
  await assertNoHorizontalScroll(page);

  // Spec 5.3, exactly: 5 nodes, 4 edges, 2 + 1 + 1 labels; 1311 by its pHash; night_feed/58 never (nothing crawled).
  await page.getByRole('button', { name: SEE_MAP }).click();
  const nodes = page.getByTestId('map-node');
  await expect(nodes).toHaveCount(5, { timeout: 20_000 });
  await expect(page.getByTestId('map-edge')).toHaveCount(4);
  await expect(page.locator('[data-testid=map-edge][data-label=observed_forward]')).toHaveCount(2);
  await expect(page.locator('[data-testid=map-edge][data-label=matching_copy]')).toHaveCount(1);
  await expect(page.locator('[data-testid=map-edge][data-label=survivor_reported]')).toHaveCount(1);
  await expect(page.locator('[data-testid=map-node][data-label="demo_city_updates/1311"]')).toHaveCount(1);
  await expect(page.locator('[data-testid=map-node][data-label*="demo_night_feed"]')).toHaveCount(0);
  const width = page.viewportSize()!.width;
  for (const box of await nodes.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))) {
    expect(box.left, 'node inside the screen').toBeGreaterThanOrEqual(0);
    expect(box.right, 'node inside the screen').toBeLessThanOrEqual(width);
  }
  await assertNoHorizontalScroll(page);

  // Beat 5: never mediation, and the s.40 route past the refusing police station, in the scenario's order.
  await goInApp(page, '/app/plan');
  await expect(page.getByTestId('r10-banner')).toBeVisible({ timeout: 20_000 });
  const steps = page.locator('[data-testid^="step-"]');
  await expect(steps).toHaveCount(S5_STEPS.length);
  expect(await steps.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice('step-'.length)))).toEqual(S5_STEPS);
  const s40 = page.getByTestId('step-s40_route');
  await expect(s40.getByRole('heading')).toHaveText(S40_TITLE);
  await expect(s40).toContainText(/১৬৬৯৯|16699/);
  await expect(s40.getByRole('link', { name: DO_IT })).toHaveAttribute('href', '/app/law/csa-40');
  await assertNoHorizontalScroll(page);

  // R12: Joya works with a caseworker, so the plan offers the written authorisation, and it opens.
  await page.getByTestId('step-authorisation').getByRole('link', { name: DO_IT }).click();
  await expect(page).toHaveURL(/\/app\/authorisation$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(AUTH_TITLE);
  await assertNoHorizontalScroll(page);

  // The hand-over: nothing chosen for her; PCSW, 72 h, consent, Send. Only the summary leaves the phone.
  await goInApp(page, '/app/handover');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  const started = Date.now();
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await page.getByRole('radio', { name: PCSW }).click();
  await page.getByRole('radio', { name: H72 }).click();
  await expect(page.getByRole('switch')).not.toBeChecked();
  await page.getByRole('switch').click();
  const posted = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/referral/handovers'));
  await page.getByRole('button', { name: SEND }).click();
  const body = (await posted).postDataJSON() as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual(['caseCode', 'expiresInHours', 'recipient', 'summary']);
  expect(body).toMatchObject({ recipient: 'pcsw', expiresInHours: 72 });
  expect(JSON.stringify(body)).not.toMatch(/data:|blob|2468/);

  const card = page.getByTestId('handover-card').first();
  await expect(card.getByRole('status')).toHaveText(WAITING);
  const link = (await card.getByTestId('handover-link').textContent())!.trim();
  expect(link).toMatch(/\/partner\/h\/[\w-]{20,}$/);

  // The PCSW partner, in a second tab: the summary only, no picture of any kind.
  const partner = await context.newPage();
  const checkPartner = watch(partner);
  await partner.goto(new URL(link).pathname);
  await expect(partner.getByTestId('partner-handover')).toBeVisible({ timeout: 20_000 });
  await expect(partner.locator('img, picture, video, canvas, svg image')).toHaveCount(0);
  await assertNoHorizontalScroll(partner);
  await partner.getByLabel(BY_FIELD).fill('Caseworker');
  await partner.getByRole('button', { name: ACK }).click();
  await expect(partner.getByTestId('partner-acked')).toBeVisible();

  // Joya's tab shows the acknowledgement by polling, Simulated, in under 30 s.
  const ack = page.getByTestId('ack');
  await expect(ack).toContainText('Caseworker', { timeout: 15_000 });
  await expect(ack.getByText(/সিমুলেটেড|Simulated/)).toBeVisible();
  expect(Date.now() - started, 'the round trip takes under 30 s').toBeLessThan(30_000);

  // Withdraw, so the run leaves nothing on the server.
  await card.getByRole('button', { name: WITHDRAW }).click();
  const deleted = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/api/referral/handovers/'));
  await page.getByRole('alertdialog').getByRole('button', { name: WITHDRAW }).click();
  expect((await deleted).status()).toBe(204);

  checkSurvivor();
  checkPartner();
});
