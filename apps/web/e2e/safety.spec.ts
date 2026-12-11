// p5-raisa (spec 8.5, 9.4, proposal 8.1): the survivor-safety acceptance, at both viewports.
// (a) Agency: nothing starts on. (b) Every question has a Skip or Not now that works. (c) Pictures stay blurred unless
// the on-device check said `safe` (spec 6.3 rule 7). (d) Plurality: a man, a minor, a gender-diverse person and a shared
// phone each reach the right plan and helplines, in words that neither gender nor blame. Observation only: if a screen
// of another module fails here, the step becomes test.fixme with the owner's issue number.
import { expect, test, type Page } from '@playwright/test';
import type { ScenarioId } from '../src/core/contracts';
import { assertNoHorizontalScroll, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

const STORE = '/src/core/store/index.ts'; // a variable path, so TypeScript does not resolve these browser-side imports
const SCENARIOS = '/src/core/demo/scenarios.ts';

const SKIP = /^(বাদ দিন|Skip)$/;
const NOT_NOW = /^(এখন নয়|Not now)$/;
const NEXT = /^(পরবর্তী|Next)$/;

/** Every choice that is on: a checked switch, checkbox, radio or native input, named by its data-mode or its text. */
function onByDefault(page: Page) {
  return page
    .locator('[role=switch][aria-checked=true], [role=checkbox][aria-checked=true], [role=radio][aria-checked=true], input:checked')
    .evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null)
      .map((e) => e.getAttribute('data-mode') ?? (e.textContent ?? '').trim()));
}

/** Reads the active case through caseStore in the browser. */
function readCase(page: Page) {
  return page.evaluate(async (path) => {
    const { caseStore } = await import(/* @vite-ignore */ path);
    const plan = await caseStore.getPlan();
    return {
      evidence: (await caseStore.listEvidence()) as { id: string; kind: string; sha256?: string }[],
      handovers: (await caseStore.listHandovers()) as unknown[],
      monitoring: (await caseStore.getMonitoring()) as { enabled: boolean },
      steps: ((plan?.steps ?? []) as { id: string }[]).map((s) => s.id),
    };
  }, STORE);
}

/** The id of the sealed screenshot, as the demo launcher finds it for beat 4. */
async function screenshotId(page: Page) {
  const { evidence } = await readCase(page);
  const shot = evidence.find((e) => e.kind === 'screenshot' && e.sha256);
  expect(shot, 'a sealed screenshot in the scenario').toBeTruthy();
  return shot!.id;
}

/** English everywhere in this test: the labels below are matched in one language (Bangla is read aloud by people). */
function english(page: Page) {
  return page.addInitScript(() => localStorage.setItem('dt.lang', 'en'));
}

test('(a) nothing is on by default on the hand-over, privacy, monitor and signals screens', async ({ page }) => {
  test.setTimeout(90_000);
  const onlyLocal = assertOnlyLocalhost(page);
  await english(page);
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');

  // Hand-over: no recipient, no duration, consent off; Not now leaves without sending anything.
  await goInApp(page, '/app/handover');
  await expect(page.getByRole('radiogroup').first()).toBeVisible();
  expect(await onByDefault(page)).toEqual([]);
  await page.getByRole('radio', { name: /^PCSW$/ }).click();
  await expect(page.getByRole('switch')).toBeVisible();
  expect(await onByDefault(page)).toEqual(['PCSW']); // only what the person just tapped
  await page.getByRole('button', { name: NOT_NOW }).click();
  expect((await readCase(page)).handovers).toEqual([]);

  // Privacy: nothing chosen for the person.
  await goInApp(page, '/app/privacy');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await onByDefault(page)).toEqual([]);

  // Monitor: a mode must always be chosen, so it starts on "manual", which is monitoring off (decisions.md).
  await goInApp(page, '/app/monitor');
  await expect(page.locator('[data-mode]').first()).toBeVisible();
  expect(await onByDefault(page)).toEqual(['manual']);
  // Opting in asks first: no source, no duration, notifications off; Not now keeps monitoring off.
  await page.locator('[data-mode="opt_in"]').click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  expect(await onByDefault(page)).toEqual(['manual', 'Off']);
  await sheet.getByRole('button', { name: NOT_NOW }).click();
  await expect(sheet).toBeHidden();
  expect((await readCase(page)).monitoring.enabled).toBe(false);

  // Signals: "keep this in my pack" starts off.
  await goInApp(page, `/app/signals/${await screenshotId(page)}`);
  await expect(page.getByRole('switch')).toBeVisible();
  expect(await onByDefault(page)).toEqual([]);
  await assertNoHorizontalScroll(page);
  onlyLocal();
});

test('(b) every intake question has a Skip that works, and nothing in it starts on except its neutral answer', async ({ page }) => {
  const onlyLocal = assertOnlyLocalhost(page);
  await english(page);
  await page.goto('/app/start');

  // Start: the language in use is the only choice made; skipping the danger question goes on to the age question.
  await expect(page.getByRole('radiogroup', { name: /danger/ })).toBeVisible();
  expect(await onByDefault(page)).toEqual(['English']);
  await page.getByRole('radiogroup', { name: /danger/ }).getByRole('button', { name: SKIP }).click();
  await expect(page).toHaveURL(/\/app\/age$/);

  // Age: nothing chosen; Skip goes on (to the PIN, as no PIN exists yet) and stores no age (FR-2.2).
  expect(await onByDefault(page)).toEqual([]);
  await page.getByRole('button', { name: SKIP }).click();
  await expect(page).toHaveURL(/\/app\/pin$/);

  // PIN: chosen twice on the pad; then the contact question starts on "No contact", its skip, and goes on without one.
  for (let round = 0; round < 2; round++) {
    for (const d of '2468') await page.getByRole('button', { name: `Digit ${d}` }).click();
    await page.getByRole('button', { name: /^OK$/ }).click();
  }
  await expect(page.getByRole('radiogroup', { name: /caseworker/ })).toBeVisible();
  expect(await onByDefault(page)).toEqual(['No contact']);
  await page.getByRole('button', { name: /^Continue$/ }).click();

  // Situation: each question has its own Skip; the three single-choice questions start on their neutral answer.
  await expect(page).toHaveURL(/\/app\/situation$/);
  const questions = page.locator('main').locator('[role=radiogroup], [role=group]');
  await expect(questions.first()).toBeVisible();
  expect(await onByDefault(page)).toEqual(['Neither', 'Prefer not to say', 'Not sure']);
  const n = await questions.count();
  for (let i = 0; i < n; i++) await questions.nth(i).getByRole('button', { name: SKIP }).click();
  await page.getByRole('button', { name: NEXT }).click();
  await expect(page).toHaveURL(/\/app\/wish$/);

  // Wish: nothing chosen; Skip then Next reaches the hub.
  expect(await onByDefault(page)).toEqual([]);
  await page.getByRole('button', { name: SKIP }).click();
  await page.getByRole('button', { name: NEXT }).click();
  await expect(page).toHaveURL(/\/app\/home$/);
  await assertNoHorizontalScroll(page);
  onlyLocal();
});

test('(c) a picture is blurred unless the check said safe, and a safe one is small and can be hidden', async ({ page }) => {
  const onlyLocal = assertOnlyLocalhost(page);
  await english(page);
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  const id = await screenshotId(page);

  // The evidence list: only pictures checked `safe` appear, as small thumbnails, and one tap hides them all.
  const safeShots = (await page.evaluate(async (path) => {
    const { caseStore } = await import(/* @vite-ignore */ path);
    return (await caseStore.listEvidence() as { blobId?: string; nsfw: string }[]).filter((e) => e.blobId && e.nsfw === 'safe').length;
  }, STORE));
  await goInApp(page, '/app/evidence');
  await expect(page.locator('main ul img')).toHaveCount(safeShots);
  await page.getByRole('button', { name: 'Hide pictures' }).click();
  await expect(page.locator('main ul img')).toHaveCount(0);

  // The seeded picture was checked `safe`: shown small, with Hide.
  await goInApp(page, `/app/evidence/${id}`);
  const clear = page.locator('main figure img');
  await expect(clear).toBeVisible();
  expect((await clear.boundingBox())!.width).toBeLessThanOrEqual(224); // max-w-40 on a phone, max-w-56 (14 rem) on a laptop
  await page.getByRole('button', { name: 'Hide picture' }).click();
  await expect(page.locator('main figure img')).toHaveCount(0);
  await expect(page.locator('main img.blur-3xl')).toHaveCount(1);

  // The same picture as if the check had been unsure: blurred, its warning, and no way to show it clear.
  await page.evaluate(async ([path, eid]) => {
    const { caseStore } = await import(/* @vite-ignore */ path);
    await caseStore.updateEvidence(eid, { nsfw: 'unsure' });
  }, [STORE, id] as const);
  await goInApp(page, '/app/evidence');
  await goInApp(page, `/app/evidence/${id}`);
  await expect(page.getByText('Hidden to protect you.')).toBeVisible();
  await expect(page.locator('main img.blur-3xl')).toHaveCount(1);
  await expect(page.locator('main figure img')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show picture' })).toHaveCount(0);
  onlyLocal();
});

// (d) Plurality. Banned words: deeptrace-ui and CLAUDE.md. "Not your fault" is the one allowed use of "fault".
const BANNED_EN = /\b(victims?|perpetrators?|dangerous)\b/i;
const FAULT_EN = /\bfault\b/i;
const NOT_FAULT_EN = /not (your|my) fault/gi;
const GENDERED_EN = /\b(she|her|hers|he|him|his)\b/i;
const BANNED_BN = /ভিকটিম/;
const FAULT_BN = /দোষ/;
const NOT_FAULT_BN = /দোষ নয়/g;

/** Fails if the visible text of the page uses a banned or (in English) a gendered word. */
async function assertKindWords(page: Page, where: string) {
  const text = await page.locator('body').innerText();
  expect(text, `${where}: banned word`).not.toMatch(BANNED_EN);
  expect(text, `${where}: banned word`).not.toMatch(BANNED_BN);
  expect(text.replace(NOT_FAULT_EN, ''), `${where}: blame`).not.toMatch(FAULT_EN);
  expect(text.replace(NOT_FAULT_BN, ''), `${where}: blame`).not.toMatch(FAULT_BN);
  expect(text, `${where}: gendered word`).not.toMatch(GENDERED_EN);
}

/** The seed fields that make each scenario count for plurality (spec 5.1). */
function seed(page: Page, id: ScenarioId) {
  return page.evaluate(async ([path, sid]) => {
    const { SCENARIOS: all } = await import(/* @vite-ignore */ path);
    const s = all[sid];
    return { gender: s.triage?.survivorGender, sharedPhone: s.triage?.sharedPhone, triage: s.triage, under18: s.extras.under18 };
  }, [SCENARIOS, id] as const);
}

for (const lang of ['bn', 'en'] as const) {
  test.describe(`(d) plurality, ${lang}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((l) => localStorage.setItem('dt.lang', l), lang);
      await page.goto('/app');
    });

    test('S4, a man: the threat path with 16236 and the plan starts with sextortion mode', async ({ page }) => {
      expect((await seed(page, 's4-male-sextortion')).gender).toBe('man');
      await loadScenario(page, 's4-male-sextortion');
      await goInApp(page, '/app/threat');
      await expect(page.locator('a[href="tel:16236"]').first()).toBeVisible();
      await assertKindWords(page, 'S4 /app/threat');
      await goInApp(page, '/app/plan');
      await expect.poll(async () => (await readCase(page)).steps).toEqual(['sextortion_mode', 'threat_path', 'seal_evidence', 'pcsw_pack']);
      await assertKindWords(page, 'S4 /app/plan');
    });

    test('S3, a minor: the child path with 1098, and nothing stored', async ({ page }) => {
      const s3 = await seed(page, 's3-minor-sextortion');
      expect(s3.triage).toBeNull();
      expect(s3.under18).toBe('yes');
      await loadScenario(page, 's3-minor-sextortion');
      await goInApp(page, '/app/age');
      await assertKindWords(page, 'S3 /app/age');
      await page.getByRole('button', { name: NEXT }).click();
      await expect(page).toHaveURL(/\/app\/child$/);
      await expect(page.locator('a[href="tel:1098"]')).toBeVisible();
      await assertKindWords(page, 'S3 /app/child');
    });

    test('S5, a gender-diverse person: the s.40 route with 16699', async ({ page }) => {
      expect((await seed(page, 's5-police-refuse')).gender).toBe('other');
      await loadScenario(page, 's5-police-refuse');
      await goInApp(page, '/app/spread/link');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await assertKindWords(page, 'S5 /app/spread/link');
      await goInApp(page, '/app/plan');
      await expect.poll(async () => (await readCase(page)).steps)
        .toEqual(['platform_report', 'pcsw_pack', 's40_route', 'family_card', 'authorisation']);
      await expect(page.getByText(/16699|১৬৬৯৯/).first()).toBeVisible();
      await assertKindWords(page, 'S5 /app/plan');
    });

    test('S2, a shared phone: opens on the neutral Notes screen and the plan starts with the threat path', async ({ page }) => {
      expect((await seed(page, 's2-threat-shared-phone')).sharedPhone).toBe(true);
      await loadScenario(page, 's2-threat-shared-phone');
      await goInApp(page, '/app');
      await expect(page.getByRole('heading', { name: /^(নোট|Notes)$/ })).toBeVisible();
      await assertKindWords(page, 'S2 /app');
      await goInApp(page, '/app/plan');
      await expect.poll(async () => (await readCase(page)).steps).toEqual(['threat_path', 'seal_evidence', 'pcsw_pack']);
      await assertKindWords(page, 'S2 /app/plan');
      await assertNoHorizontalScroll(page);
    });
  });
}
