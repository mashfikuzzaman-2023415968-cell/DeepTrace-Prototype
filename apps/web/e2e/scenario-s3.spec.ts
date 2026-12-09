// Scenario S3, Rakib, 17 (spec 1.2, 5.1; FR-2.2, rule R2): the child path. Help is shown and nothing is stored:
// every IndexedDB store on the device is empty afterwards, and the age answer is in no storage at all.
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertOnlyLocalhost, loadScenario } from './helpers';

/** Rows in every object store of every IndexedDB database on this origin (raw API, not the app's own store). */
const rowsOnDevice = (page: Page) => page.evaluate(async () => {
  const counts: Record<string, number> = {};
  for (const { name } of await indexedDB.databases()) {
    if (!name) continue;
    const db = await new Promise<IDBDatabase>((ok, fail) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
    for (const store of Array.from(db.objectStoreNames)) {
      counts[`${name}.${store}`] = await new Promise<number>((ok, fail) => {
        const r = db.transaction(store).objectStore(store).count();
        r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
      });
    }
    db.close();
  }
  return counts;
});

/** Everything in local and session storage, to prove the age answer is not there. */
const webStorage = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));

const expectNothingStored = async (page: Page) => {
  const rows = await rowsOnDevice(page);
  expect(Object.values(rows).every((n) => n === 0), JSON.stringify(rows)).toBe(true);
  expect(await webStorage(page)).not.toMatch(/under18|age|child/i);
};

test.beforeEach(async ({ page }) => {
  await page.route('https://www.google.com/**', (r) => r.fulfill({ body: '<title>away</title>', contentType: 'text/html' }));
});

for (const answer of [/^(হ্যাঁ|Yes)$/, /^(নিশ্চিত নই|Not sure)$/]) {
  test(`"${answer.source}" on the age question: the child path, its helplines, and an empty device`, async ({ page }) => {
    const onlyLocal = assertOnlyLocalhost(page);
    await page.goto('/app');
    await page.getByRole('button', { name: /^(খুলুন|Open)$/ }).click();
    await page.getByRole('radio', { name: /^(না|No)$/ }).click(); // no danger right now
    await page.getByRole('radio', { name: answer }).click();
    await page.getByRole('button', { name: /^(পরবর্তী|Next)$/ }).click();

    await expect(page).toHaveURL(/\/app\/child$/);
    for (const n of [/১০৯৮|1098/, /১০৯|109/, /৯৯৯|999/]) await expect(page.getByText(n).first()).toBeVisible();
    await expect(page.locator('input[type=file]')).toHaveCount(0); // no upload anywhere on the child path
    await expect(page.locator('textarea')).toHaveCount(0); // and nothing to describe
    await assertNoHorizontalScroll(page);
    await expectNothingStored(page);
    onlyLocal();
  });
}

test('loading the S3 scenario creates no case either', async ({ page }) => {
  await page.goto('/app');
  await loadScenario(page, 's3-minor-sextortion');
  await expect(page).toHaveURL(/\/app\/age$/);
  await expectNothingStored(page);
});
