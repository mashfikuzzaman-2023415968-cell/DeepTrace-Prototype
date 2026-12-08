// p1-sara (spec 8.1, 9.1): seal a fixture at both viewports with the real model, the custody log, T-NOUPLOAD, and the
// live half of T-PHASH. `GEN_PAIRS=1 npx playwright test e2e/p1-sara.spec.ts -g "gen pairs" --project=desktop`
// measures the fixtures' pHashes in the browser and writes src/modules/seal/fixtures/pairs.json; the default run
// proves the file still matches the pictures. pHash distances are measured, never typed in (spec 5.3).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

const FIXTURES = join(process.cwd(), 'src/modules/seal/fixtures'); // Playwright runs in apps/web
const PAIRS_FILE = join(FIXTURES, 'pairs.json');
/** The five versions of one landscape, then four pictures that have nothing to do with it. */
const FAMILY = ['original.png', 'reencode-q60.jpg', 'crop.png', 'crop-90.png', 'screenshot-of-screenshot.png'];
const OTHERS = ['unrelated-1.png', 'unrelated-2.png', 'unrelated-3.png', 'unrelated-4.png'];
/** What a pair must prove. `notRecognised` is a known limit: the same picture, outside what a pHash can see. */
type Band = 'likely' | 'possible' | 'unrelated' | 'notRecognised';
interface Pair {
  a: string;
  b: string;
  hamming: number;
  expect: Band;
}
interface PairsFile {
  pictures: Record<string, string>;
  pairs: Pair[];
}
const EXPECT: [string, string, Band][] = [
  ['original.png', 'reencode-q60.jpg', 'likely'],
  ['original.png', 'crop.png', 'likely'],
  ['original.png', 'crop-90.png', 'possible'],
  ['original.png', 'screenshot-of-screenshot.png', 'notRecognised'],
  ...OTHERS.map((o): [string, string, Band] => ['original.png', o, 'unrelated']),
  ...OTHERS.flatMap((a, i) => OTHERS.slice(i + 1).map((b): [string, string, Band] => [a, b, 'unrelated'])),
];

/** Number of differing bits between two 16-hex pHashes (the same rule as core/hash, written here for Node). */
function hamming(a: string, b: string): number {
  return (BigInt(`0x${a}`) ^ BigInt(`0x${b}`)).toString(2).replace(/0/g, '').length;
}

/** Each fixture's pHash, computed in the page by the app's own hash module (the canvas path a live seal uses). */
async function phashesInBrowser(page: Page, names: string[]): Promise<Record<string, string>> {
  await page.goto('/');
  return page.evaluate(async (list) => {
    const path = '/src/core/hash/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { phash } = await import(/* @vite-ignore */ path);
    const out: Record<string, string> = {};
    for (const name of list) {
      const bitmap = await createImageBitmap(await (await fetch(`/src/modules/seal/fixtures/${name}`)).blob());
      out[name] = await phash(bitmap);
    }
    return out;
  }, names);
}

test('gen pairs', async ({ page }, info) => {
  test.skip(process.env.GEN_PAIRS !== '1', 'writes fixtures/pairs.json; run only with GEN_PAIRS=1');
  test.skip(info.project.name !== 'desktop', 'one writer is enough');
  const pictures = await phashesInBrowser(page, [...FAMILY, ...OTHERS]);
  const pairs: Pair[] = EXPECT.map(([a, b, band]) => ({ a, b, expect: band, hamming: hamming(pictures[a], pictures[b]) }));
  const file: PairsFile = {
    pictures,
    pairs,
  };
  writeFileSync(PAIRS_FILE, `${JSON.stringify(file, null, 2)}\n`);
});

test("T-PHASH live: the fixtures' pHashes recomputed in the browser equal pairs.json, and every pair is in its band", async ({ page }) => {
  test.skip(!existsSync(PAIRS_FILE), 'pairs.json not generated yet (GEN_PAIRS=1)');
  const file = JSON.parse(readFileSync(PAIRS_FILE, 'utf8')) as PairsFile;
  const live = await phashesInBrowser(page, [...FAMILY, ...OTHERS]);
  for (const name of [...FAMILY, ...OTHERS]) {
    expect(live[name], name).toMatch(/^[0-9a-f]{16}$/);
    expect(live[name], `${name} recomputed`).toBe(file.pictures[name]);
  }
  for (const { a, b, hamming: measured, expect: band } of file.pairs) {
    const d = hamming(live[a], live[b]);
    expect(d, `${a} | ${b}`).toBe(measured);
    if (band === 'likely') expect(d, `${a} | ${b} within 10`).toBeLessThanOrEqual(10);
    else if (band === 'possible') expect(d, `${a} | ${b} between 11 and 14`).toBeGreaterThan(10);
    else expect(d, `${a} | ${b} above 18`).toBeGreaterThan(18);
  }
});

// The screen may be in Bangla (the default) or in English: every name matches either.
const PICK = /ছবি বা স্ক্রিনশট বেছে নিন|Pick a picture or screenshot/;
const SEAL = /^(সিল করুন|Seal)$/;
const LINK = /^(লিংক|Link)$/;

/** An unlocked case with the S1 seed, then a screen reached without a full page load (which locks the vault again). */
async function openInApp(page: Page, path: string) {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, path);
  // Generous: the seal screen starts loading the model at once, and in headless software rendering that keeps
  // the main thread busy for seconds while two projects run in parallel.
  await expect(page.getByRole('heading', { level: 1 }), 'the screen has rendered').toBeVisible({ timeout: 20_000 });
}

/** Picks a file the way a person does: the button opens the chooser, the chooser hands over the file. */
async function pickFile(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: PICK }).click()]);
  await chooser.setFiles(file);
}

test('seal a fixture with the real model: the sealed chip with its time, 2 or more custody entries, and nothing but a fingerprint ever leaves (T-NOUPLOAD)', async ({ page }) => {
  const noUpload = assertNoImageUpload(page);
  const onlyLocal = assertOnlyLocalhost(page);
  // Every request that carries a body to the API, with its method, path and parsed JSON: to prove what left the phone.
  const sent: { method: string; path: string; body: unknown }[] = [];
  page.on('request', (r) => {
    if (r.method() === 'GET' || !new URL(r.url()).pathname.startsWith('/api/')) return;
    sent.push({ method: r.method(), path: new URL(r.url()).pathname, body: r.postDataJSON() });
  });
  await openInApp(page, '/app/seal');
  await pickFile(page, join(FIXTURES, 'original.png'));

  // The check runs on this phone with the real model; the first load takes a few seconds.
  await expect(page.getByRole('button', { name: SEAL }), 'Seal is enabled once the check has answered').toBeEnabled({ timeout: 45_000 });
  await expect(page.getByText(/পরীক্ষায় নগ্নতা পাওয়া যায়নি|found no nudity/), 'the neutral fixture is called safe').toBeVisible();

  await page.getByText(/কোথায় দেখেছেন|Where did you see it/).click(); // the optional details
  await page.getByLabel(LINK).fill('https://facebook.com/fake.page.demo/posts/101');
  await page.getByRole('button', { name: SEAL }).click();
  expect(sent, 'sealing itself sends nothing').toEqual([]);

  await expect(page.getByText(/^(সিল করা|Sealed) · /), 'the sealed chip carries the time').toBeVisible();
  await expect(page.getByText(/ফিঙ্গারপ্রিন্ট [0-9a-f]{8}…|Fingerprint [0-9a-f]{8}…/), 'and the first characters of the fingerprint').toBeVisible();
  await assertNoHorizontalScroll(page);

  // The time receipt is the one call to the server, and the survivor taps for it (FR-3.5).
  await page.getByRole('button', { name: /সময়ের রসিদ নিন|Get a time receipt/ }).click();
  // The card itself confirms it, with the server time (the toast says the same in a second status region).
  const confirmed = page.getByRole('status').filter({ hasText: /(?:[0-9]|[০-৯]):(?:[0-9]|[০-৯])/ });
  await expect(confirmed, 'the card confirms it with the server time').toHaveCount(1, { timeout: 10_000 });
  await expect(page.getByRole('button', { name: /সময়ের রসিদ নিন|Get a time receipt/ }), 'and no longer offers a second receipt').toHaveCount(0);
  expect(sent, 'exactly one request, and its whole body is the fingerprint').toHaveLength(1);
  expect(sent[0].method).toBe('POST');
  expect(sent[0].path).toBe('/api/receipts');
  expect(sent[0].body).toEqual({ sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });

  await page.getByRole('button', { name: /প্রমাণ দেখুন|View evidence/ }).click();
  await expect(page).toHaveURL(/\/app\/evidence\/[0-9a-f-]{36}$/);
  const history = page.getByRole('list', { name: /রেকর্ডের ইতিহাস|Record history/ });
  await expect(history.getByRole('listitem')).not.toHaveCount(0);
  expect(await history.getByRole('listitem').count(), 'custody entries of this evidence').toBeGreaterThanOrEqual(3); // sealed, details, receipt
  await expect(page.getByText(/রেকর্ড অক্ষত|Chain intact/)).toBeVisible();
  await expect(page.getByText(/সার্ভারের সময়|Server time/), 'the receipt with the server clock').toBeVisible();
  await assertNoHorizontalScroll(page);
  noUpload();
  onlyLocal();
});

test('a file that is not a picture: the message is shown, nothing is sealed and nothing is sent', async ({ page }) => {
  const noUpload = assertNoImageUpload(page);
  await openInApp(page, '/app/seal');
  await pickFile(page, { name: 'not-a-picture.png', mimeType: 'image/png', buffer: Buffer.from('this is not a picture at all') });
  await expect(page.getByRole('alert')).toContainText(/পড়া যায়নি|could not read this file/, { timeout: 20_000 }); // same reason as above
  await expect(page.getByRole('button', { name: SEAL })).toHaveCount(0); // there is nothing to seal
  await goInApp(page, '/app/evidence');
  // The model the seal screen started is still loading in the background here, so the list can be slow to render.
  await expect(page.getByRole('list').getByRole('listitem'), 'only the four seeded items').toHaveCount(4, { timeout: 20_000 });
  noUpload();
});

test('?source=threat: the heading changes and the item is sealed as a message', async ({ page }) => {
  await openInApp(page, '/app/seal?source=threat');
  await expect(page.getByRole('heading', { level: 1, name: /হুমকির বার্তাগুলো সিল করুন|Seal the threatening messages/ })).toBeVisible();
  await pickFile(page, join(FIXTURES, 'original.png'));
  await expect(page.getByRole('button', { name: SEAL })).toBeEnabled({ timeout: 30_000 });
  await page.getByRole('button', { name: SEAL }).click();
  await expect(page.getByText(/^(সিল করা|Sealed) · /)).toBeVisible();
  await page.getByRole('button', { name: /প্রমাণ দেখুন|View evidence/ }).click();
  await expect(page.getByText(/^(বার্তা|Message)$/)).toBeVisible(); // the kind read from the threat page
});

test('the evidence list and a detail page render at this viewport without horizontal scroll', async ({ page }) => {
  await openInApp(page, '/app/evidence');
  const rows = page.getByRole('list').getByRole('listitem');
  await expect(rows, 'the four seeded items').toHaveCount(4);
  await assertNoHorizontalScroll(page);
  await expect(page.getByText(/^(সিল করা|Sealed)$/), 'every row carries the sealed badge').toHaveCount(4);
  await rows.filter({ hasText: /সময়ের রসিদ|Time receipt/ }).first().click(); // the seeded screenshot: fingerprints and a receipt
  await expect(page.getByText(/ফিঙ্গারপ্রিন্ট|Fingerprints/)).toBeVisible();
  await expect(page.getByText(/রেকর্ড অক্ষত|Chain intact/)).toBeVisible();
  await assertNoHorizontalScroll(page);
});
