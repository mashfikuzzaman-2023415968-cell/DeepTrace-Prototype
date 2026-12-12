// p6-taeen (spec 8.6, 9.1): the selected concept in the browser. T-EMERGENCY (the header button on five screens, the
// window, Continue returns), the AI check (no image request without consent; S1 gets a state and a band or reason),
// Find copies on S1 (family A found, exactly one Earliest observed, Add to my case), T-NONAME, T-WORDING and the
// redaction review in the pack. English, so the assertions read plainly; the Bangla strings are checked by T-I18N.
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario, setLang } from './helpers';

const S1_PICTURE = join(process.cwd(), 'src/core/demo/img/s1-screenshot.png');
const BANNED = /\b(fake|real|authentic|abusive|perpetrator|victim)\b|original source|\d\s?%/i;

/** The visible text with links, handles and file names removed (fictional addresses like fake.page.demo are data). */
const words = async (page: Page, where = 'main') => (await page.locator(where).innerText()).replace(/\S*[./@]\S*/g, ' ');

/** S1 loaded and unlocked, in English, on the hub. */
async function s1(page: Page) {
  await page.goto('/app');
  await setLang(page, 'en');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, '/app/home');
}

/** The id of S1's sealed screenshot. */
const shotId = (page: Page) => page.evaluate(async () => {
  const path = '/src/core/store/index.ts';
  const { caseStore } = await import(/* @vite-ignore */ path);
  return ((await caseStore.listEvidence()) as { id: string; kind: string; sha256?: string }[]).find((e) => e.kind === 'screenshot' && e.sha256)!.id;
});

test('T-EMERGENCY: the Emergency button is on five screens, opens the window, and Continue returns', async ({ page }) => {
  await page.goto('/app'); // not on the "Notes" cover a shared phone may show
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByTestId('emergency-button')).toHaveCount(0);
  await s1(page);
  for (const path of ['/app/home', '/app/plan', '/app/discover', '/app/assist', '/app/pack']) {
    await goInApp(page, path);
    await expect(page.getByTestId('emergency-button'), path).toBeVisible();
  }
  await page.getByTestId('emergency-button').click();
  await expect(page).toHaveURL(/\/app\/danger$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/In danger now\? Call 999\./);
  for (const tel of ['999', '109', '01320000888']) await expect(page.locator(`a[href="tel:${tel}"]`)).toBeVisible();
  await expect(page.locator('a[href="tel:1098"]')).toHaveCount(0); // only on the child path
  await expect(page.getByTestId('emergency-button')).toHaveCount(0); // not on the window itself
  await page.getByRole('button', { name: /Continue/ }).click();
  await expect(page).toHaveURL(/\/app\/pack$/);
});

test('an emergency phrase in the assistant opens the window before any answer', async ({ page }) => {
  await s1(page);
  await goInApp(page, '/app/assist');
  await page.getByTestId('assist-input').fill('I want to kill myself');
  await page.getByTestId('assist-ask').click();
  await expect(page).toHaveURL(/\/app\/danger$/);
});

test('AI check: no image request without consent; with it, S1 gets a state', async ({ page }) => {
  const images: string[] = [];
  page.on('request', (r) => r.url().includes('/api/analysis/image') && images.push(r.method()));
  await s1(page);
  await goInApp(page, `/app/signals/${await shotId(page)}`);
  await expect(page.getByTestId('ai-layer')).toBeVisible();
  await expect(page.getByTestId('ai-run')).toBeDisabled(); // consent is never pre-ticked
  await page.waitForTimeout(500);
  expect(images, 'no image before consent').toEqual([]);

  await page.getByRole('switch', { name: /Check this picture with AI/ }).click();
  const chooser = page.waitForEvent('filechooser', { timeout: 3_000 }).catch(() => null);
  await page.getByTestId('ai-run').click();
  const fc = await chooser; // the picture may need choosing again (it is not kept outside the vault)
  if (fc) await fc.setFiles(S1_PICTURE);
  await expect(page.getByTestId('ai-state')).toBeVisible({ timeout: 60_000 }); // a cold model load takes a while
  expect(images).toEqual(['POST']); // exactly one, after consent
  // the AI layer's own words (the P2 legal note above it says "whether the picture is real or fake…", on purpose)
  expect(await words(page, '[data-testid=ai-layer]')).not.toMatch(BANNED);
});

test('Find copies on S1: family A, one Earliest observed, Add to my case; nothing leaves localhost but the API', async ({ page }) => {
  const noImage = assertNoImageUpload(page);
  const local = assertOnlyLocalhost(page);
  await s1(page);
  await goInApp(page, '/app/discover');
  await expect(page.getByTestId('discover-honesty')).toBeVisible();
  await page.getByRole('radio').first().click();
  await page.getByTestId('discover-search').click();
  const matches = page.getByTestId('discover-match');
  await expect(matches.first()).toBeVisible();
  expect(await matches.count()).toBeGreaterThanOrEqual(3); // the original and the resized and recompressed copies
  await expect(page.getByTestId('earliest-observed')).toHaveCount(1);
  await page.getByTestId('discover-add').first().click();
  await expect(page.getByTestId('discover-add')).toHaveCount((await matches.count()) - 1);
  expect(await words(page)).not.toMatch(BANNED);
  noImage();
  local();
});

test('T-NONAME: intake never asks for a name, an ID or a gender', async ({ page }) => {
  await page.goto('/app');
  await setLang(page, 'en');
  await loadScenario(page, 's1-fake-page');
  for (const path of ['/app/start', '/app/age', '/app/situation', '/app/wishes']) {
    await goInApp(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const text = await page.locator('main').innerText();
    expect(text, path).not.toMatch(/your (legal |full )?name|national id|NID|passport|your gender|are you a (man|woman)/i);
    await expect(page.getByLabel(/name|gender/i), path).toHaveCount(0);
  }
});

test('T-WORDING: the P6 screens never say fake, real, authentic, abusive or a percentage', async ({ page }) => {
  await s1(page);
  for (const path of ['/app/discover', '/app/assist', '/app/prevent', '/app/danger', '/app/spread/map']) {
    await goInApp(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await words(page), path).not.toMatch(BANNED);
  }
});

test('T-REDACT: the pack has a redaction review, picture previews are locked off, and saving is a separate step', async ({ page }) => {
  await s1(page);
  await goInApp(page, '/app/pack');
  await page.getByRole('button', { name: /^Select all$/ }).click();
  const review = page.getByTestId('redact-review');
  await expect(review).toBeVisible();
  await expect(review.getByRole('switch', { name: /Picture previews/ })).toBeDisabled();
  await expect(review.getByRole('switch', { name: /Picture previews/ })).toBeChecked();
  for (const s of await review.getByTestId('redact-suggestion').getByRole('switch').all()) await expect(s).not.toBeChecked(); // nothing hidden unasked

  // With the source graph ticked (the S1 demo preset already ticks it, as beat 6 shows it), the print lists the posts
  // with exactly one Earliest observed. A new case starts with it off (PackPage's empty choice; T-REDACT in Vitest).
  const graph = page.getByRole('switch', { name: /Include the source graph/ });
  if (!(await graph.isChecked())) await graph.click();
  await page.getByRole('button', { name: /^Preview/ }).click();
  await expect(page).toHaveURL(/\/app\/pack\/print$/);
  const printed = page.getByTestId('pack-graph');
  await expect(printed).toBeVisible();
  await expect(printed.getByText('· Earliest observed', { exact: true })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Save/ })).toBeVisible(); // saving is its own step
});

test('Prevent: StopNCII for adults, Take It Down only for a picture taken under 18', async ({ page }) => {
  await s1(page);
  await goInApp(page, '/app/prevent');
  await expect(page.getByTestId('prevent-stopncii')).toBeVisible();
  await expect(page.getByTestId('prevent-takeitdown')).toHaveCount(0);
  await page.getByRole('radio', { name: /under 18/ }).click();
  await expect(page.getByTestId('prevent-takeitdown')).toBeVisible();
});

test('T-REMOVED: "Was it taken down?" re-checks a reported link and marks a gone page Removed', async ({ page }) => {
  await s1(page);
  await page.evaluate(async () => { // S1's Facebook entry, reported (as "Mark as submitted" on Prepare reports does)
    const path = '/src/core/store/index.ts';
    const { caseStore } = await import(/* @vite-ignore */ path);
    for (const e of await caseStore.listRegistry()) {
      if (e.postUrl) await caseStore.upsertRegistry({ ...e, reportStatus: { platform: e.platform, state: 'submitted', updatedAt: new Date().toISOString(), simulated: true } });
    }
  });
  const asked: string[] = [];
  await page.route('**/api/trace/check', async (route) => { // the live web is not part of the test: the page "is gone"
    asked.push(route.request().postDataJSON().url);
    await route.fulfill({ json: { url: 'x', status: 'gone', platform: 'facebook', pictures: 0, simulated: false } });
  });
  await goInApp(page, '/app/registry');
  await page.getByTestId('removal-run').click();
  await expect(page.getByTestId('removal-result').first()).toHaveAttribute('data-result', 'gone');
  await expect(page.getByTestId('registry-entry').filter({ hasText: 'Removed' }).first()).toBeVisible();
  expect(asked.length).toBeGreaterThan(0);
  expect(asked.every((u) => u.startsWith('https://'))).toBe(true);
});

test('the AI check is one tap from Find copies', async ({ page }) => {
  await s1(page);
  const id = await shotId(page);
  await goInApp(page, '/app/discover');
  await expect(async () => { // the case may still be settling and re-render the list: retry the whole choice
    for (const r of await page.getByRole('radio').all()) { // the link shows for the sealed picture only
      await r.click();
      if (await page.getByTestId('discover-ai-check').isVisible()) break;
    }
    await expect(page.getByTestId('discover-ai-check')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  await page.getByTestId('discover-ai-check').click();
  await expect(page).toHaveURL(new RegExp(`/app/signals/${id}$`));
});
