// Scenario S2 (spec 5.1; demo beats 1 and 2): Shathi, 29, threatened by an ex-partner, on a shared phone.
// "Notes" landing → QuickExit and Back → unlock → the shared-phone plan → seal a threat → registry Survivor-reported.
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario, unlock } from './helpers';

// The S2 seed picture: a screenshot of text bubbles, no person (fictional). Playwright runs in apps/web.
const THREAT_PNG = join(process.cwd(), 'src/core/demo/img/s2-threat-1.png');
const ACCOUNT = '@demo_ex_partner';

/** Reads the active case's registry and evidence through caseStore in the browser. */
function readCase(page: Page) {
  return page.evaluate(async () => {
    const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { caseStore } = await import(/* @vite-ignore */ path);
    return {
      registry: (await caseStore.listRegistry()) as { label: string; username?: string; evidenceIds: string[] }[],
      evidence: (await caseStore.listEvidence()) as { id: string; kind: string; source: string }[],
    };
  });
}

test.beforeEach(async ({ page }) => {
  // QuickExit leaves for a search page; answer it locally so the test never touches the internet.
  await page.route('https://www.google.com/**', (r) => r.fulfill({ body: '<title>away</title>', contentType: 'text/html' }));
});

test('S2 end to end: Notes, QuickExit, unlock, shared-phone plan, seal a threat, Survivor-reported', async ({ page }) => {
  test.setTimeout(120_000); // the seal step loads the on-device model, slow in headless software rendering
  const noUpload = assertNoImageUpload(page);

  // Beat 1: the app looks like a notes app, with the exit always visible.
  await page.goto('/app');
  await expect(page).toHaveTitle('Notes');
  await loadScenario(page, 's2-threat-shared-phone');
  await goInApp(page, '/app/threat');
  await page.evaluate(() => sessionStorage.setItem('probe', '1'));
  await page.getByRole('button', { name: /Exit|বের/ }).first().click();
  await expect(page).toHaveURL(/google\.com/);
  await page.goBack();
  await expect(page).toHaveURL(/\/app(\/unlock)?$/); // never back on the threat or an intake screen
  expect(await page.evaluate(() => sessionStorage.getItem('probe'))).toBeNull();

  // Return and unlock with the demo PIN; from here only localhost is ever contacted.
  const onlyLocal = assertOnlyLocalhost(page);
  await unlock(page);

  // The shared phone: steps that could alert the person wait, folded, at the end; the exit is large.
  await goInApp(page, '/app/threat/prevent');
  await expect(page.getByTestId('leave-now')).toBeVisible();
  await expect(page.locator('ol [data-testid="tstep-block"], ol [data-testid="tstep-secure"]')).toHaveCount(0);
  await page.getByTestId('later').getByRole('button').first().click(); // open "Later, when it is safe"
  await expect(page.getByTestId('later').getByTestId('tstep-block')).toBeVisible();
  await expect(page.getByTestId('later').getByTestId('tstep-secure')).toBeVisible();
  await assertNoHorizontalScroll(page);

  // Beat 2: seal a threatening message on the seal screen the threat path links to.
  await goInApp(page, '/app/seal?source=threat');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: /ছবি বা স্ক্রিনশট বেছে নিন|Pick a picture or screenshot/ }).click(),
  ]);
  await chooser.setFiles(THREAT_PNG);
  const seal = page.getByRole('button', { name: /^(সিল করুন|Seal)$/ });
  await expect(seal).toBeEnabled({ timeout: 45_000 });
  await page.getByText(/কোথায় দেখেছেন|Where did you see it/).click(); // the optional details
  await page.getByRole('radio', { name: /^(WhatsApp|হোয়াটসঅ্যাপ)$/ }).click();
  await page.getByLabel(/^(Account|অ্যাকাউন্ট)$/).fill(ACCOUNT);
  await seal.click();
  await expect(page.getByText(/^(সিল করা|Sealed) · /)).toBeVisible();

  // Back on the threat path: add that account to the registry, Survivor-reported, exactly one label.
  await goInApp(page, '/app/threat');
  const offer = page.getByTestId('registry-offer').filter({ hasText: ACCOUNT });
  await offer.getByRole('button').click();
  await expect(offer.getByText(/Survivor-reported|আপনার জানানো/).first()).toBeVisible();

  const { registry, evidence } = await readCase(page);
  expect(registry).toHaveLength(1);
  expect(registry[0]).toMatchObject({ label: 'survivor_reported', username: ACCOUNT });
  const sealed = evidence.find((e) => e.id === registry[0].evidenceIds[0]);
  expect(sealed).toMatchObject({ kind: 'message', source: 'threat' });
  await assertNoHorizontalScroll(page);
  noUpload();
  onlyLocal();
});
