// Scenario S1, Mitu (spec 1.2): the table of 1.2 minute by minute. Part 1 is what she does herself, from the neutral
// landing to a sealed screenshot, typing nothing but the PIN. Part 2 opens each later screen on the seeded S1 case.
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

const S1_SCREENSHOT = join(process.cwd(), 'src/core/demo/img/s1-screenshot.png'); // Playwright runs in apps/web
const radio = (page: Page, name: RegExp) => page.getByRole('radio', { name });
const next = (page: Page) => page.getByRole('button', { name: /^(পরবর্তী|Next)$/ }).click();

/** The active case and its plan, read in the browser through the real store. */
const store = (page: Page) => page.evaluate(async () => {
  const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
  const { caseStore } = await import(/* @vite-ignore */ path);
  return { c: await caseStore.getActiveCase(), plan: await caseStore.getPlan(), evidence: await caseStore.listEvidence() };
});

/** Types a PIN on the PinPad (it accepts physical digits and Enter): the only thing Mitu ever types. */
async function typePin(page: Page) {
  await page.getByText(/পিন|PIN/).first().waitFor();
  await page.keyboard.type('2468');
  await page.keyboard.press('Enter');
}

test.beforeEach(async ({ page }) => {
  // QuickExit's neutral page, so nothing leaves localhost even if it is tapped.
  await page.route('https://www.google.com/**', (r) => r.fulfill({ body: '<title>away</title>', contentType: 'text/html' }));
});

test('minutes 0 to 4: Notes, no danger, adult, PIN, two situations, three wishes, a sealed screenshot', async ({ page }) => {
  test.setTimeout(120_000); // the on-device check loads the real model once
  const noUpload = assertNoImageUpload(page);
  const onlyLocal = assertOnlyLocalhost(page);

  // 0 `/app`: a notes app, no logo.
  await page.goto('/app');
  await expect(page).toHaveTitle('Notes');
  await page.getByRole('button', { name: /^(খুলুন|Open)$/ }).click();
  // 1 `/app/start`: Bangla by default, no danger now, QuickExit visible.
  await expect(page.getByRole('button', { name: /দ্রুত বের হন|Quick exit/ })).toBeVisible();
  await radio(page, /^(না|No)$/).click();
  // 2 `/app/age`, `/app/pin`: not under 18 (never stored), PIN 2468, the case code, no name.
  await radio(page, /^(না|No)$/).click();
  await next(page);
  await typePin(page);
  await typePin(page);
  await expect(page.getByText(/^NT-[A-Z0-9]{4}$/)).toBeVisible();
  await page.getByRole('button', { name: /^(এগিয়ে যান|Continue)$/ }).click();
  // 3 `/app/situation`, `/app/wish`: taps only.
  await page.getByRole('checkbox', { name: /নকল ছবি|fake image/ }).click();
  await page.getByRole('checkbox', { name: /অনলাইনে|online/ }).click();
  await next(page);
  for (const wish of [/সরাতে চাই|Take it down/, /প্রমাণ|proof/, /পুলিশে|police/]) await page.getByRole('checkbox', { name: wish }).click();
  await next(page);
  await expect(page).toHaveURL(/\/app\/home$/);
  const { c } = await store(page);
  expect(c.triage).toMatchObject({ situations: ['fake_image', 'image_online'], wishes: ['remove', 'keep_proof', 'police'] });
  expect(JSON.stringify(c)).not.toMatch(/under18|"age"/); // the age answer is never stored

  // 4 `/app/seal`: the screenshot of the page, checked on the phone, then sealed.
  await goInApp(page, '/app/seal');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'),
    page.getByRole('button', { name: /ছবি বা স্ক্রিনশট বেছে নিন|Pick a picture or screenshot/ }).click()]);
  await chooser.setFiles(S1_SCREENSHOT);
  const seal = page.getByRole('button', { name: /^(সিল করুন|Seal)$/ });
  await expect(seal).toBeEnabled({ timeout: 60_000 });
  await seal.click();
  await expect(page.getByText(/^(সিল করা|Sealed) · /)).toBeVisible();
  const { evidence } = await store(page);
  expect(evidence).toHaveLength(1);
  expect(evidence[0].sha256).toMatch(/^[0-9a-f]{64}$/);
  await assertNoHorizontalScroll(page);
  noUpload(); // sealing sent no image bytes
  onlyLocal();
});

test('minutes 5 to 9 on the seeded S1 case: map, plan, family card, pack, hand-over, ladder', async ({ page }) => {
  const onlyLocal = assertOnlyLocalhost(page);
  const noUpload = assertNoImageUpload(page);
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');

  // 5 `/app/spread/map`: the page post and the two group copies, "earliest seen", never "origin".
  await goInApp(page, '/app/spread/map');
  await expect(page.getByTestId('map-node')).toHaveCount(3, { timeout: 20_000 });
  await expect(page.getByTestId('map-edge')).toHaveCount(2);
  await expect(page.getByText(/origin|উৎস/i)).toHaveCount(0);
  await assertNoHorizontalScroll(page);

  // 6 `/app/plan`: four steps from R3, R4, R6, R10 (R13 fires for every adult case, D-13), and never mediation.
  await goInApp(page, '/app/plan');
  await expect(page.getByText(/মধ্যস্থতা \(আপস\) ব্যবহার করা হয় না|Mediation is not used for image abuse cases/)).toBeVisible();
  const { plan } = await store(page);
  expect([...plan.firedRules].sort()).toEqual(['R10', 'R13', 'R3', 'R4', 'R6']);
  expect(plan.steps.map((s: { id: string }) => s.id)).toEqual(['platform_report', 'seal_evidence', 'pcsw_pack', 'family_card']);
  await page.getByRole('button', { name: /কেন এটি দেখছি|Why am I seeing this/ }).click();
  for (const r of ['R3', 'R4', 'R6', 'R10']) await expect(page.getByRole('dialog').getByText(new RegExp(`^${r} · `))).toBeVisible();
  await page.keyboard.press('Escape');

  // 7 `/app/family-card`: real or fake, it is an offence, and not her fault.
  await goInApp(page, '/app/family-card');
  await expect(page.getByText(/ছবি আসল হোক বা নকল|Whether the picture is real or fake/).first()).toBeVisible();
  await expect(page.getByText(/এটি তার দোষ নয়|It is not their fault/).first()).toBeVisible();

  // 8 `/app/pack/print` and `/app/handover`: no images, the blank s.65B(4) page; what they will and will not receive.
  await goInApp(page, '/app/pack/print');
  await expect(page.getByTestId('pack-certificate').getByRole('heading')).toContainText(/৬৫খ\(৪\)|s\.65B\(4\)/);
  expect(await page.locator('main img').count()).toBe(0);
  await goInApp(page, '/app/handover');
  await page.getByRole('radio', { name: /পিসিএসডব্লিউ|PCSW/ }).first().click();
  await expect(page.getByTestId('will-receive')).toContainText(/তাঁরা পাবেন|They will receive/);
  await expect(page.getByTestId('will-not-receive')).toContainText(/আপনার ছবি বা স্ক্রিনশট|Your pictures or screenshots/);

  // 9 `/app/ladder`: the check-ins at 24 h, 72 h, 7 d and 14 d.
  await goInApp(page, '/app/ladder');
  for (const when of [/২৪ ঘণ্টা পর|After 24 hours/, /৭২ ঘণ্টা পর|After 72 hours/, /৭ দিন পর|After 7 days/, /১৪ দিন পর|After 14 days/]) {
    await expect(page.getByText(when).first()).toBeVisible();
  }
  await assertNoHorizontalScroll(page);
  noUpload();
  onlyLocal();
});
