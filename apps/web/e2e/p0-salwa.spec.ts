// p0-salwa: the demo hashes of spec 5.3, computed by the real phash() in a real browser (the canvas path a live
// seal uses). `GEN_HASHES=1 npx playwright test e2e/p0-salwa.spec.ts -g "gen hashes" --project=desktop` writes the lock
// file; the default run is T-HASHLOCK, which proves the lock still matches the pictures and the story's distances.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const ROOT = new URL('../../../', import.meta.url);
const RECIPE_FILE = new URL('shared/demo-hashes.json', ROOT);
const LOCK_FILE = new URL('shared/demo-hashes.lock.json', ROOT);
const HASH_MODULE = '/src/core/hash/index.ts'; // p0-sara; until it is merged these tests skip with a reason

type Recipe = {
  origins: Record<string, { picture: string }>;
  derived: Record<string, { from: string; flip: number[]; hamming: number }>;
};
const recipe: Recipe = JSON.parse(readFileSync(RECIPE_FILE, 'utf8'));
// Browser global used inside page.evaluate; declared here so the spec compiles with or without the DOM lib.
declare const createImageBitmap: (blob: Blob) => Promise<unknown>;

/** Flips bit i of a 16-hex pHash; bit 0 is the most significant (spec 4.2, row-major). */
function flip(hash: string, bits: number[]): string {
  let v = BigInt(`0x${hash}`);
  for (const i of bits) v ^= 1n << BigInt(63 - i);
  return v.toString(16).padStart(16, '0');
}

function hamming(a: string, b: string): number {
  return (BigInt(`0x${a}`) ^ BigInt(`0x${b}`)).toString(2).replace(/0/g, '').length;
}

/** Each origin picture's pHash, computed in the page by the app's own hash module. */
async function originsInBrowser(page: Page): Promise<Record<string, string>> {
  await page.goto('/');
  const pictures = Object.fromEntries(Object.entries(recipe.origins).map(([k, o]) => [k, '/' + o.picture.replace(/^apps\/web\//, '')]));
  return page.evaluate(async ({ modulePath, pictures }) => {
    const { phash } = await import(/* @vite-ignore */ modulePath);
    const out: Record<string, string> = {};
    for (const [key, url] of Object.entries(pictures)) {
      const bitmap = await createImageBitmap(await (await fetch(url)).blob());
      out[key] = await phash(bitmap);
    }
    return out;
  }, { modulePath: HASH_MODULE, pictures });
}

async function skipUntilHashIsMerged(page: Page) {
  await page.goto('/');
  // Vite answers a missing file with the SPA page (200, text/html), so look at the type, not the status.
  const type = await page.evaluate(async (p) => (await fetch(p)).headers.get('content-type') ?? '', HASH_MODULE);
  test.skip(!type.includes('javascript'), 'core/hash (p0-sara) is not merged yet');
}

test('gen hashes', async ({ page }, info) => {
  test.skip(process.env.GEN_HASHES !== '1', 'writes the lock file; run only with GEN_HASHES=1');
  test.skip(info.project.name !== 'desktop', 'one writer is enough');
  await skipUntilHashIsMerged(page);
  const lock = await originsInBrowser(page);
  for (const [key, d] of Object.entries(recipe.derived)) lock[key] = flip(lock[d.from], d.flip);
  writeFileSync(LOCK_FILE, JSON.stringify(lock, null, 2) + '\n');
});

test('T-HASHLOCK: origins recomputed in the browser equal the lock, and every distance is exact', async ({ page }) => {
  await skipUntilHashIsMerged(page);
  test.skip(!existsSync(LOCK_FILE), 'lock file not generated yet (late P0)');
  const lock: Record<string, string> = JSON.parse(readFileSync(LOCK_FILE, 'utf8'));
  const live = await originsInBrowser(page);

  for (const key of Object.keys(recipe.origins)) {
    expect(live[key], `${key} recomputed`).toBe(lock[key]);
    const ones = hamming(lock[key], '0'.repeat(16));
    expect(ones, `${key} bits set (a flat picture gives a degenerate hash)`).toBeGreaterThanOrEqual(20);
    expect(ones).toBeLessThanOrEqual(44);
  }
  for (const [key, d] of Object.entries(recipe.derived)) {
    expect(lock[key], key).toMatch(/^[0-9a-f]{16}$/);
    expect(hamming(lock[key], lock[d.from]), `${key} to ${d.from}`).toBe(d.hamming);
  }
  expect(hamming(lock.A_origin, lock.B_origin), 'the two origins are unrelated').toBeGreaterThan(14);
  for (const u of ['U_unrelated1', 'U_unrelated2']) {
    expect(hamming(lock[u], lock.A_origin), `${u} to A`).toBeGreaterThan(14);
    expect(hamming(lock[u], lock.B_origin), `${u} to B`).toBeGreaterThan(14);
  }
});
