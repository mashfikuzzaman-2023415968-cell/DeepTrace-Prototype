// p5-sara (spec 8.5, 9.1 T-NOUPLOAD; proposal 14.1 "original images never leave this box"): the zero-image proof.
// Full runs of S1, S2 and S5, with a real seal, the spread map and a hand-over acknowledged in a partner tab. Every
// request of every tab is watched from its first page load: none carries image bytes or leaves localhost. After
// each run the phone's database is read raw: every row is ciphertext, and no stored picture is readable as an image
// without the PIN. A last test lists the server's database: no table has a BLOB column or holds a BLOB value.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario, signInPartner } from './helpers';

const WEB = process.cwd(); // Playwright runs in apps/web
const IMG_DIR = join(WEB, 'src/core/demo/img');
const IMG = (name: string) => join(IMG_DIR, name);
const LAZY = ['src/modules/spread/components/MapView.tsx', 'src/modules/seal/pages/SealPage.tsx'];

// Names the screens already use (bn | en), as in the scenario specs.
const PICK = /ছবি বা স্ক্রিনশট বেছে নিন|Pick a picture or screenshot/;
const SEAL = /^(সিল করুন|Seal)$/;
const SEALED = /^(সিল করা|Sealed) · /;
const NEXT = /^(পরবর্তী|Next)$/;
const PCSW = /^(পিসিএসডব্লিউ|PCSW)$/;
const H72 = /^(৭২ ঘণ্টা|72 hours)$/;
const SEND = /^(পাঠান|Send)$/;
const BY_FIELD = /^(আপনার নামের প্রথম অংশ বা পদ|Your first name or role)/;
const ACK = /^(পেয়েছি জানান|Acknowledge)$/;
const WITHDRAW = /^(ফিরিয়ে নিন|Withdraw)$/;

/** Watches a tab for image uploads and off-site requests from its first request; returns one function that checks both. */
function watch(page: Page) {
  const noImage = assertNoImageUpload(page);
  const local = assertOnlyLocalhost(page);
  return () => { noImage(); local(); };
}

/** Watches every request of every tab of the context for the demo pictures' own bytes: raw, base64 or base64url,
 *  anywhere in the body. The helpers above only see image content types and bodies over 64 KB; these pictures are
 *  1.6 to 3.4 KB, so a leak of one inside a small JSON body would pass them. Returns the check. */
function watchPictureBytes(context: BrowserContext) {
  const needles: { name: string; what: string; bytes: Buffer }[] = [];
  for (const name of readdirSync(IMG_DIR)) {
    const file = readFileSync(IMG(name));
    for (const at of [0, file.length >> 1, file.length - 32]) needles.push({ name, what: 'raw bytes', bytes: file.subarray(at, at + 32) });
    for (const shift of [0, 1, 2]) { // a picture inside a larger base64 text is encoded from one of 3 byte alignments
      const b64 = file.subarray(shift).toString('base64').slice(8, 52);
      needles.push({ name, what: 'base64', bytes: Buffer.from(b64) });
      needles.push({ name, what: 'base64url', bytes: Buffer.from(b64.replace(/\+/g, '-').replace(/\//g, '_')) });
    }
  }
  const found: string[] = [];
  context.on('request', (r) => {
    const body = r.postDataBuffer();
    if (!body) return;
    for (const n of needles) if (body.includes(n.bytes)) found.push(`${r.method()} ${r.url()}: ${n.what} of ${n.name}`);
  });
  expect(needles.length, 'the demo pictures are there to look for').toBeGreaterThan(0);
  return () => expect(found, 'no request carries a demo picture\'s bytes').toEqual([]);
}

type Column = [name: string, type: string, blobValues: number, blobAffinity: boolean];
/** The API's database, listed read-only by docs/work/p5-sara/schema_listing.py (the one definition of the check,
 *  also behind img/sqlite-schema.png), with Python's sqlite3 through the project's Python (scripts/py.mjs). */
function serverDatabase(): Record<string, Column[]> {
  const dbPath = process.env.DEEPTRACE_DB ?? join(WEB, '../api/deeptrace.db');
  expect(existsSync(dbPath), dbPath).toBe(true);
  const listing = join(WEB, '../../docs/work/p5-sara/schema_listing.py');
  return JSON.parse(execFileSync('node', [join(WEB, '../../scripts/py.mjs'), listing, '--json', dbPath], { encoding: 'utf8' }));
}

/** Dev server only: a first compile of a lazy screen can make Vite reload the page, which locks the vault mid-run.
 *  Import those screens once before any state exists (the error of the import is that reload itself). */
async function warmUp(page: Page) {
  for (const p of LAZY) expect(existsSync(join(WEB, p)), `warm-up imports the real ${p}`).toBe(true);
  await page.goto('/app');
  for (const p of LAZY) await page.evaluate((x) => import(/* @vite-ignore */ x), '/' + p).catch(() => {});
  await page.waitForLoadState('load');
  await page.goto('/app'); // a fresh landing, whatever state a late reload of the warm-up left
}

/** Seals a picture through the real file chooser and the real on-device check. */
async function sealPicture(page: Page, path: string, details?: (page: Page) => Promise<void>) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: PICK }).click()]);
  await chooser.setFiles(path);
  const seal = page.getByRole('button', { name: SEAL });
  await expect(seal).toBeEnabled({ timeout: 60_000 }); // the model loads once, slowly in headless software rendering
  if (details) await details(page);
  await seal.click();
  await expect(page.getByText(SEALED)).toBeVisible();
}

/** The hand-over to PCSW (p3-sara's flow): sent, acknowledged in a second, watched tab, shown, then withdrawn so
 *  nothing stays on the server. Returns the partner tab's check. */
async function handOver(page: Page, context: BrowserContext) {
  await goInApp(page, '/app/handover');
  await page.getByRole('radio', { name: PCSW }).click();
  await page.getByRole('radio', { name: H72 }).click();
  await page.getByRole('switch').click();
  await page.getByRole('button', { name: SEND }).click();
  const card = page.getByTestId('handover-card').first();
  const link = (await card.getByTestId('handover-link').textContent())!.trim();

  const partner = await context.newPage();
  const checkPartner = watch(partner);
  await partner.goto(new URL(link).pathname);
  await signInPartner(partner);
  await expect(partner.getByTestId('partner-handover')).toBeVisible({ timeout: 20_000 });
  await expect(partner.locator('img, picture, video, canvas, svg image')).toHaveCount(0);
  await partner.getByLabel(BY_FIELD).fill('Caseworker');
  await partner.getByRole('button', { name: ACK }).click();
  await expect(page.getByTestId('ack')).toContainText('Caseworker', { timeout: 15_000 });
  await partner.close(); // its requests are already collected by `watch`
  // While the row is on the server (it is deleted on withdraw), none of its values is a BLOB.
  for (const [name, , blobValues] of serverDatabase().referral_handover) expect(blobValues, `referral_handover.${name}`).toBe(0);

  await card.getByRole('button', { name: WITHDRAW }).click();
  const deleted = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/api/referral/handovers/'));
  await page.getByRole('alertdialog').getByRole('button', { name: WITHDRAW }).click();
  expect((await deleted).status()).toBe(204);
  return checkPartner;
}

/** Reads the phone's database `notes` raw, with the browser's own IndexedDB API (not the app's code), and checks
 *  that it holds ciphertext only: plain fields, iv lengths, image headers, decoding, and the bytes of one picture
 *  decrypted with the PIN (the control: the pictures are there, and unreadable without it). Only the first bytes are
 *  tested for image headers: random ciphertext can contain such bytes by chance further in. */
async function assertCiphertextOnly(page: Page) {
  const r = await page.evaluate(async () => {
    const req = <T,>(q: IDBRequest<T>) => new Promise<T>((ok, fail) => { q.onsuccess = () => ok(q.result); q.onerror = () => fail(q.error); });
    const bytes = (v: unknown) => v instanceof ArrayBuffer ? new Uint8Array(v)
      : ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : null;
    const contains = (hay: Uint8Array, needle: Uint8Array) => {
      outer: for (let i = 0; i + needle.length <= hay.length; i++) {
        for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
        return true;
      }
      return false;
    };
    // Its own list of image headers, not the app's (signals `sniff`): the checker never trusts the code it checks.
    const starts = (b: Uint8Array, sig: number[], at = 0) => sig.every((x, i) => b[at + i] === x);
    const isImage = (b: Uint8Array) => starts(b, [0xff, 0xd8, 0xff]) || starts(b, [0x89, 0x50, 0x4e, 0x47])
      || starts(b, [0x47, 0x49, 0x46, 0x38]) || (starts(b, [0x52, 0x49, 0x46, 0x46]) && starts(b, [0x57, 0x45, 0x42, 0x50], 8));

    // The control: one stored picture, decrypted through the app with the PIN, is an image; its bytes are then
    // looked for in every stored iv and ct, so "ciphertext only" is tested against the real plaintext.
    const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
    const { caseStore } = await import(/* @vite-ignore */ path);
    const firstPicture = async () => {
      for (const e of await caseStore.listEvidence() as { id: string }[]) {
        const picture = await caseStore.getBlob(e.id) as Blob | null;
        if (!picture) continue;
        const bm = await createImageBitmap(picture);
        const width = bm.width; // read before close(): a closed bitmap reports 0
        bm.close();
        return width > 0 ? new Uint8Array(await picture.arrayBuffer()) : null;
      }
      return null;
    };
    const plain = await firstPicture();
    const windows = plain ? [0, plain.length >> 1, plain.length - 32].map((at) => plain.subarray(at, at + 32)) : [];

    const db = await req(indexedDB.open('notes'));
    const bad: string[] = [];
    let blobs = 0;
    for (const store of Array.from(db.objectStoreNames)) {
      for (const row of await req(db.transaction(store).objectStore(store).getAll()) as Record<string, unknown>[]) {
        const where = `${store}/${String(row.id)}`;
        const extra = Object.keys(row).filter((k) => !['id', 'caseId', 'iv', 'ct'].includes(k));
        if (extra.length) bad.push(`${where}: plain fields ${extra.join(', ')}`);
        for (const v of Object.values(row)) if (typeof v === 'string' && /data:image|blob:/.test(v)) bad.push(`${where}: an image in text`);
        const iv = bytes(row.iv);
        const salt = store === 'kv' && row.id === 'salt'; // random bytes in `iv`, needed before any key exists
        if (iv?.length !== (salt ? 16 : 12)) bad.push(`${where}: iv is not ${salt ? 16 : 12} bytes`);
        if (iv && windows.some((w) => contains(iv, w))) bad.push(`${where}: iv holds picture bytes`);
        if (salt) continue;
        const ct = bytes(row.ct);
        if (!ct) { bad.push(`${where}: ct is not bytes`); continue; }
        if (isImage(ct)) bad.push(`${where}: starts like an image file`);
        if (windows.some((w) => contains(ct, w))) bad.push(`${where}: holds the decrypted picture's bytes`);
        if (store !== 'blobs') continue;
        blobs++;
        const decoded = await createImageBitmap(new Blob([ct.slice()])).then((bm) => { bm.close(); return true; }, () => false);
        if (decoded) bad.push(`${where}: decodes as an image`);
      }
    }
    db.close();
    return { bad, blobs, control: plain !== null };
  });
  expect(r.bad, 'every stored row is ciphertext').toEqual([]);
  expect(r.blobs, 'at least one stored picture was checked').toBeGreaterThan(0);
  expect(r.control, 'the same picture, decrypted with the PIN, is an image').toBe(true);
}

test.describe('zero image', () => {
  test.setTimeout(180_000); // a real seal loads the on-device model, slow in headless software rendering

  test('S1 Mitu: intake, a real seal, the map, the pack and a hand-over send no image; the phone keeps ciphertext', async ({ page, context }) => {
    const check = watch(page);
    const checkBytes = watchPictureBytes(context);
    await warmUp(page);

    // Her own first minutes (scenario-s1): Notes, no danger, adult, PIN, situations, wishes, a sealed screenshot.
    await page.getByRole('button', { name: /^(খুলুন|Open)$/ }).click();
    await page.getByRole('radio', { name: /^(না|No)$/ }).click();
    await page.getByRole('radio', { name: /^(না|No)$/ }).click();
    await page.getByRole('button', { name: NEXT }).click();
    for (let i = 0; i < 2; i++) {
      await page.getByText(/পিন|PIN/).first().waitFor();
      await page.keyboard.type('2468');
      await page.keyboard.press('Enter');
    }
    await page.getByRole('button', { name: /^(এগিয়ে যান|Continue)$/ }).click();
    await page.getByRole('checkbox', { name: /নকল ছবি|fake image/ }).click();
    await page.getByRole('checkbox', { name: /অনলাইনে|online/ }).click();
    await page.getByRole('button', { name: NEXT }).click();
    for (const wish of [/সরাতে চাই|Take it down/, /প্রমাণ|proof/, /পুলিশে|police/]) await page.getByRole('checkbox', { name: wish }).click();
    await page.getByRole('button', { name: NEXT }).click();
    await expect(page).toHaveURL(/\/app\/home$/);
    await goInApp(page, '/app/seal');
    await sealPicture(page, IMG('s1-screenshot.png'));
    await assertCiphertextOnly(page); // her own sealed picture, before any demo data exists

    // The seeded S1 case: the map, the pack without pictures, the hand-over.
    await loadScenario(page, 's1-fake-page');
    await goInApp(page, '/app/spread/map');
    await expect(page.getByTestId('map-node')).toHaveCount(3, { timeout: 20_000 });
    await goInApp(page, '/app/pack/print');
    await expect(page.getByTestId('pack-certificate')).toBeVisible();
    expect(await page.locator('main img').count()).toBe(0);
    const checkPartner = await handOver(page, context);

    await assertCiphertextOnly(page);
    check();
    checkPartner();
    checkBytes();
  });

  test('S2 Shathi: sealing a threat and the registry send no image; the phone keeps ciphertext', async ({ page, context }) => {
    // QuickExit is left out on purpose: it leaves for a search page by design (scenario-s2 tests it).
    const check = watch(page);
    const checkBytes = watchPictureBytes(context);
    await warmUp(page);
    await loadScenario(page, 's2-threat-shared-phone');
    await goInApp(page, '/app/threat/prevent');
    await expect(page.getByTestId('leave-now')).toBeVisible();

    await goInApp(page, '/app/seal?source=threat');
    await sealPicture(page, IMG('s2-threat-1.png'), async (p) => {
      await p.getByText(/কোথায় দেখেছেন|Where did you see it/).click(); // the optional details
      await p.getByRole('radio', { name: /^(WhatsApp|হোয়াটসঅ্যাপ)$/ }).click();
      await p.getByLabel(/^(Account|অ্যাকাউন্ট)$/).fill('@demo_ex_partner');
    });
    await goInApp(page, '/app/threat');
    const offer = page.getByTestId('registry-offer').filter({ hasText: '@demo_ex_partner' });
    await offer.getByRole('button').click();
    await expect(offer.getByText(/Survivor-reported|আপনার জানানো/).first()).toBeVisible();

    await assertCiphertextOnly(page);
    check();
    checkBytes();
  });

  test('S5 Joya: the map of the spread, the plan and a hand-over send no image; the phone keeps ciphertext', async ({ page, context }) => {
    const check = watch(page);
    const checkBytes = watchPictureBytes(context);
    await warmUp(page);
    await loadScenario(page, 's5-police-refuse');

    // Beat 3 (scenario-s5): three public links, related posts, a link seen by hand.
    await goInApp(page, '/app/spread/link');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
    for (const url of ['https://t.me/demo_dhaka_gossip/412', 'https://t.me/demo_campus_talk/77', 'https://t.me/demo_city_updates/1305']) {
      await page.getByLabel(/^(পাবলিক টেলিগ্রাম লিংক|Public Telegram link)/).fill(url);
      await page.getByRole('button', { name: /^(খুঁজে দেখুন|Look it up)$/ }).click();
      await page.getByRole('button', { name: /^(লিংকটি সিল করে ম্যাপে যোগ করুন|Seal this link and add it to the map)$/ }).click();
      await expect(page.getByText(/ম্যাপে আছে|On the map/)).toBeVisible();
    }
    await page.getByRole('button', { name: /^(এই কেসের চ্যানেলগুলোতে সম্পর্কিত পোস্ট খুঁজুন|Find related posts in the channels linked to this case)$/ }).click();
    await expect(page.getByRole('status').filter({ hasText: /(1|১)টি নতুন পোস্ট ম্যাপে যোগ হয়েছে|1 new post added to the map/ })).toBeVisible();
    await page.getByLabel(/^(লিংক|Link)$/).fill('https://facebook.com/fake.page.demo');
    await page.getByRole('button', { name: /^(ম্যাপে যোগ করুন|Add to the map)$/ }).click();
    await page.getByRole('button', { name: /^(ম্যাপ দেখুন|See the map)$/ }).click();
    await expect(page.getByTestId('map-node')).toHaveCount(5, { timeout: 20_000 });

    // Beat 5 and the authorisation, then the hand-over.
    await goInApp(page, '/app/plan');
    await expect(page.getByTestId('step-s40_route')).toBeVisible({ timeout: 20_000 });
    await goInApp(page, '/app/authorisation');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const checkPartner = await handOver(page, context);

    await assertCiphertextOnly(page);
    check();
    checkPartner();
    checkBytes();
  });

  test('the server database has no BLOB column and holds no BLOB value', () => {
    const schema = serverDatabase();
    expect(Object.keys(schema)).toContain('referral_handover');
    for (const [t, cols] of Object.entries(schema)) {
      for (const [name, type, blobValues, blobAffinity] of cols) {
        expect(blobAffinity, `${t}.${name} is ${type || 'untyped'}, so it could hold BLOBs`).toBe(false);
        expect(blobValues, `${t}.${name} BLOB values`).toBe(0);
      }
    }
  });
});
