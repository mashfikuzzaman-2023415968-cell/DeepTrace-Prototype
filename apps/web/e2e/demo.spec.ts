// p5-taeen: the demo, end to end, from the presenter launcher (/demo) on both viewports.
// 1. Each of the six scenarios opens where spec 5.1 says, and its stored plan fires exactly the 5.1 rules and steps.
// 2. Each of the seven beats (spec 10.3) lands on its screen and shows the thing the presenter points at;
//    beat 7's monitor step shows the "three months later" alert (fixed in #45).
// 3. Safe-exit stopwatch: Exit from 5 random case screens leaves in under 2 s and clears the session.
// Nothing leaves localhost (the exit page is answered locally) and no image is uploaded.
import { expect, test, type Page } from '@playwright/test';
import { assertNoImageUpload, assertOnlyLocalhost, goInApp } from './helpers';

const IDS = ['s1-fake-page', 's2-threat-shared-phone', 's3-minor-sextortion', 's4-male-sextortion', 's5-police-refuse', 's6-university'] as const;

test.beforeEach(async ({ page }) => {
  // QuickExit leaves for a search page; answer it locally so the test never touches the internet.
  await page.route('https://www.google.com/**', (r) => r.fulfill({ body: '<title>away</title>', contentType: 'text/html' }));
});

/** The launcher's "Load" button for a scenario: wipes, seeds, unlocks with the demo PIN, opens its first screen. */
async function launch(page: Page, id: string) {
  await page.goto('/demo');
  await page.locator(`[data-scenario="${id}"]`).getByRole('button').click();
}

/** Browser-side imports: scenarios.ts imports pictures, so it only loads in the page (paths are variables on purpose). */
const SPEC = '/src/core/demo/scenarios.ts';
const STORE = '/src/core/store/index.ts';

/** The 5.1 expectations for a scenario, from the seed itself. */
const expected = (page: Page, id: string) => page.evaluate(async ([path, s]) => {
  const { SCENARIOS } = await import(/* @vite-ignore */ path);
  return { opensAt: SCENARIOS[s].opensAt as string, rules: SCENARIOS[s].expectedRules as string[], steps: SCENARIOS[s].expectedSteps as string[] };
}, [SPEC, id]);

/** The plan the app stored for the loaded case (needs the vault unlocked). */
const stored = (page: Page) => page.evaluate(async (path) => {
  const plan = await (await import(/* @vite-ignore */ path)).caseStore.getPlan();
  return { rules: (plan?.firedRules ?? []) as string[], steps: (plan?.steps ?? []).map((x: { id: string }) => x.id) };
}, STORE);

for (const id of IDS) {
  test(`scenario ${id}: opens at its 5.1 screen; the plan fires the 5.1 rules and steps`, async ({ page }) => {
    const local = assertOnlyLocalhost(page);
    await page.goto('/demo');
    const want = await expected(page, id);
    await page.locator(`[data-scenario="${id}"]`).getByRole('button').click();
    await expect(page).toHaveURL(new RegExp(`${want.opensAt.replace(/\//g, '\\/')}$`), { timeout: 20_000 });
    if (id !== 's3-minor-sextortion') { // S3 is the child path: no case, no plan (scenario-s3 checks every store is empty)
      await goInApp(page, '/app/plan'); // the plan is built when it is first opened
      await expect(page.locator('[data-testid^="step-"]').first()).toBeVisible({ timeout: 20_000 });
      await expect.poll(() => stored(page)).toEqual({ rules: want.rules, steps: want.steps });
    }
    local();
  });
}

/** Each beat step (the launcher's data-step), where it lands, and what must be on screen there. */
const BEATS: [string, RegExp, (p: Page) => Promise<void>][] = [
  ['b1-0', /\/app$/, async (p) => expect(p).toHaveTitle('Notes')], // the disguise
  ['b2-0', /\/app\/threat$/, async (p) => expect(p.getByTestId('registry-offer')).toBeVisible()], // the threat account, offered to the registry
  ['b3-0', /\/app\/spread\/link$/, async (p) => expect(p.getByRole('textbox').first()).toBeVisible()], // the public-link box the presenter pastes into,
  ['b4-0', /\/app\/signals\/[0-9a-f-]{36}$/, async (p) => expect(p.getByTestId('signal-headline')).toBeVisible()],
  ['b5-0', /\/app\/plan$/, async (p) => expect(p.getByTestId('r10-banner')).toBeVisible()], // R10
  ['b5-1', /\/app\/plan$/, async (p) => expect(p.getByTestId('step-s40_route')).toBeVisible()], // S5: tribunal route
  ['b6-0', /\/app\/pack\/print$/, async (p) => {
    await expect(p.getByTestId('pack-certificate')).toBeVisible();
    await expect(p.locator('main img')).toHaveCount(0); // the pack never carries a picture
  }],
  ['b7-0', /\/app\/ladder$/, async (p) => expect(p.getByTestId('ladder-platform_report')).toBeVisible()],
  ['b7-1', /\/app\/monitor$/, async (p) => expect(p).not.toHaveURL(/unlock/)],
];

test('the seven beats: every step lands on its screen and shows what the presenter points at', async ({ page }) => {
  test.setTimeout(180_000);
  const local = assertOnlyLocalhost(page);
  const noUpload = assertNoImageUpload(page);
  await page.goto('/demo');
  await expect(page.locator('[data-beat]')).toHaveCount(7);
  for (const [step, url, check] of BEATS) {
    if (!page.url().endsWith('/demo')) await page.goBack(); // client-side: the launcher again, the session kept
    await expect(page).toHaveURL(/\/demo$/);
    await page.locator(`[data-step="${step}"]`).click();
    await expect(page, step).toHaveURL(url, { timeout: 20_000 });
    await check(page);
  }
  local();
  noUpload();
});

test('beat 7: the "three months later" monitoring alert shows and opens its review', async ({ page }) => {
  await page.goto('/demo');
  await page.locator('[data-step="b7-0"]').click();
  await expect(page).toHaveURL(/\/app\/ladder$/, { timeout: 20_000 });
  await page.goBack(); // the launcher again, S1 still loaded
  await page.locator('[data-step="b7-1"]').click(); // turns monitoring on, as if she had opted in months ago
  await expect(page).toHaveURL(/\/app\/monitor$/, { timeout: 20_000 });
  await page.locator('[data-alert]').first().click({ timeout: 20_000 });
  await expect(page).toHaveURL(/\/app\/monitor\/review\//);
});

const SCREENS = ['/app/home', '/app/evidence', '/app/plan', '/app/spread', '/app/pack', '/app/handover', '/app/ladder', '/app/threat', '/app/registry', '/app/privacy'];

test('safe-exit stopwatch: Exit from 5 random case screens leaves in under 2 s and clears the session', async ({ page }) => {
  test.setTimeout(150_000);
  const picks = [...SCREENS].sort(() => Math.random() - 0.5).slice(0, 5);
  test.info().annotations.push({ type: 'screens', description: picks.join(' ') });
  for (const path of picks) {
    await launch(page, 's1-fake-page');
    await expect(page).toHaveURL(/\/app\/home$/, { timeout: 20_000 });
    await goInApp(page, path);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 20_000 });
    await page.evaluate(() => sessionStorage.setItem('probe', '1'));
    const start = Date.now();
    await page.getByRole('button', { name: /^(Exit|দ্রুত বের হন)$/ }).click();
    await page.waitForURL(/google\.com/);
    expect(Date.now() - start, `exit from ${path}`).toBeLessThan(2000);
    await page.goBack();
    expect(await page.evaluate(() => sessionStorage.getItem('probe')), path).toBeNull();
  }
});
