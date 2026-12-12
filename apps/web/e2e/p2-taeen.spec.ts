// p2-taeen: signals (beat 4: no indicators, pack toggle off) and the private account registry (exactly one label).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

const FIXTURE = 'src/modules/signals/__fixtures__/stripped-q60.jpg';

/** Runs in the browser through the real store (a variable path, so TypeScript does not resolve it). */
const store = <T,>(page: Page, fn: string) => page.evaluate(async (body) => {
  const path = '/src/core/store/index.ts';
  const { caseStore } = await import(/* @vite-ignore */ path);
  return new Function('caseStore', `return (async () => { ${body} })()`)(caseStore);
}, fn) as Promise<T>;

test.beforeEach(async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
});

test('S1 screenshot: signals say no indicators, never "real", and the pack toggle starts off', async ({ page }) => {
  const check = assertOnlyLocalhost(page);
  const id = await store<string>(page, "return (await caseStore.listEvidence()).find((e) => e.sha256 && e.mime === 'image/png').id");
  await goInApp(page, `/app/signals/${id}`);
  const headline = page.getByTestId('signal-headline');
  await expect(headline).toHaveAttribute('data-state', 'no_indicators');
  await expect(headline).toContainText(/এর মানে এই নয় যে ছবিটি আসল|does not mean the picture is real/);
  await expect(page.getByText(/%/)).toHaveCount(0); // never a percentage
  await expect(page.getByRole('switch', { name: /এটি আমার প্যাকে রাখুন|Include this in my pack/ })).not.toBeChecked();
  await expect(page.getByRole('switch', { name: /AI|এআই/ })).not.toBeChecked(); // the AI check's consent (CP-14) too
  await expect(page.getByRole('link', { name: /আইন কী বলে|what the law says/ })).toHaveAttribute('href', '/app/law/csa-25');
  const saved = await store<{ state: string; includeInPack: boolean }>(page, `return (await caseStore.listEvidence()).find((e) => e.id === '${id}').signals`);
  expect(saved).toMatchObject({ state: 'no_indicators', includeInPack: false });
  await assertNoHorizontalScroll(page);
  check();
});

test('registry: add an account with exactly one label; Officially verified needs a reference', async ({ page }) => {
  await goInApp(page, '/app/registry/edit');
  await page.getByLabel(/ইউজারনেম|Username/).fill('@demo_city_updates');
  await page.getByRole('radio', { name: /^(টেলিগ্রাম|Telegram)$/ }).click();
  await page.getByRole('radio', { name: /^(ছড়িয়ে দেওয়া|Sharing)$/ }).click();
  const labels = page.getByRole('radiogroup', { name: /অ্যাকাউন্ট সম্পর্কে|know about this account/ }).getByRole('radio');
  await expect(labels).toHaveCount(4);
  for (const r of await labels.all()) await expect(r).not.toBeChecked(); // nothing preselected
  await page.getByRole('radio', { name: /আনুষ্ঠানিকভাবে|Officially verified/ }).click();
  await page.getByRole('button', { name: /^(সেভ করুন|Save)$/ }).click();
  await expect(page.getByRole('alert').filter({ hasText: /সূত্র নম্বর|reference/ })).toBeVisible();
  await page.getByRole('radio', { name: /^(নিজে দেখা|Observed)$/ }).click();
  await page.getByRole('button', { name: /^(সেভ করুন|Save)$/ }).click();
  await expect(page).toHaveURL(/\/app\/registry$/);
  await expect(page.getByTestId('registry-private-note')).toBeVisible();
  const entry = await store<{ label: string; includeIn: string[] }>(page,
    "return (await caseStore.listRegistry()).find((e) => e.username === '@demo_city_updates')");
  expect(entry).toMatchObject({ label: 'observed', includeIn: [] });
  await expect(page.getByTestId('registry-entry').filter({ hasText: '@demo_city_updates' })).toBeVisible();
  await assertNoHorizontalScroll(page);
});

test('a picture that is not kept: the same file is asked for again; a different file is refused', async ({ page }) => {
  const sha = createHash('sha256').update(readFileSync(FIXTURE)).digest('hex');
  // An "unsure" picture is sealed without its pixels (the seal module keeps only safe pictures), like a real one.
  const id = await store<string>(page, `return (await caseStore.addEvidence({ kind: 'image', source: 'survivor', nsfw: 'unsure',
    context: {}, sha256: '${sha}', mime: 'image/jpeg' })).id`);
  await goInApp(page, `/app/signals/${id}`);
  await page.locator('input[type=file]').setInputFiles({ name: 'other.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not the same file') });
  await expect(page.getByRole('alert')).toContainText(/সিল করা ফাইল নয়|different file/);
  await expect(page.getByTestId('signal-headline')).toHaveCount(0); // nothing analysed
  await page.locator('input[type=file]').setInputFiles(FIXTURE);
  await expect(page.getByTestId('signal-headline')).toHaveAttribute('data-state', 'indicators_found');
  await expect(page.getByText(/ইঙ্গিতের মাত্রা: মাঝারি|Hint level: medium/)).toBeVisible();
});
