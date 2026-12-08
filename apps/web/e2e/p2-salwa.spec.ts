// p2-salwa: survivor-controlled monitoring, demo beat "it does not end at the first takedown", on both viewports.
// S1 → /app/monitor → opt in → a simulated alert → Add to my case → the map data has the new node and edge.
import { expect, test, type Page } from '@playwright/test';
import bn from '../src/modules/monitor/i18n/bn.json' with { type: 'json' };
import { assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario } from './helpers';

/** The case's map, read in the page through caseStore (the session stays unlocked: no reload). */
const graph = (page: Page) => page.evaluate(async () => {
  const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
  const { caseStore } = await import(/* @vite-ignore */ path);
  return caseStore.getGraph() as Promise<{ nodes: { id: string; url?: string }[]; edges: { from: string; to: string; label: string }[] }>;
});

async function s1(page: Page) {
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, '/app/monitor');
  await expect(page.locator('[data-mode="manual"]')).toHaveAttribute('aria-checked', 'true'); // off by default
}

test('S1: opt in, a potential match appears, Add to my case adds a node and a Matching copy edge', async ({ page }) => {
  const local = assertOnlyLocalhost(page);
  const noImages = assertNoImageUpload(page);
  const watchBodies: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('/api/monitoring/watch')) watchBodies.push(r.postData() ?? ''); });

  await s1(page);
  const before = await graph(page);
  await page.locator('[data-mode="opt_in"]').click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('checkbox', { name: bn.src.simulated_public_feed }).click();
  await sheet.getByRole('radio', { name: '৩০ দিন' }).click();
  await sheet.getByRole('radio', { name: bn.notify.in_app }).click();
  await sheet.getByRole('button', { name: bn.optin.start }).click();

  await expect(page.locator('[data-notice]')).toHaveText(bn.notice);
  await expect(page.locator('[data-watch="on"]')).toBeVisible();
  // Only the new post is offered: the two group posts already in the case are not "new".
  await expect(page.locator('[data-alert]')).toHaveCount(1);
  expect(JSON.parse(watchBodies[0]).phashes.every((p: string) => /^[0-9a-f]{16}$/.test(p))).toBe(true);

  await page.locator('[data-alert]').click();
  await expect(page).toHaveURL(/\/app\/monitor\/review\//);
  await page.getByRole('button', { name: bn.review.add }).click();
  await expect(page.locator('[data-done="approved"]')).toBeVisible();

  const after = await graph(page);
  expect(after.nodes.length).toBe(before.nodes.length + 1);
  const node = after.nodes.find((n) => n.url === 'https://facebook.com/groups/demo.dhaka.talk/posts/905');
  expect(node).toBeTruthy();
  expect(after.edges.filter((e) => e.to === node!.id && e.label === 'matching_copy')).toHaveLength(1);
  noImages();
  local();
});

test('the review screen cannot be reached without opt-in', async ({ page }) => {
  await s1(page);
  await goInApp(page, '/app/monitor/review/anything');
  await expect(page).toHaveURL(/\/app\/monitor$/);
});

test('Stop asks first, says evidence stays, and returns to Manual', async ({ page }) => {
  await s1(page);
  await page.locator('[data-mode="opt_in"]').click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('checkbox', { name: bn.src.link_watch }).click();
  await sheet.getByRole('radio', { name: '৭ দিন' }).click();
  await sheet.getByRole('button', { name: bn.optin.start }).click();
  await page.getByRole('button', { name: bn.links.check }).click();
  await expect(page.locator('[data-links] li')).not.toHaveCount(0);
  await page.locator('[data-watch]').getByRole('button', { name: bn.stop }).click();
  await expect(page.getByRole('alertdialog').or(page.getByRole('dialog'))).toContainText(bn.keep);
  await page.getByRole('dialog').or(page.getByRole('alertdialog')).getByRole('button', { name: bn.stop }).click();
  await expect(page.locator('[data-mode="manual"]')).toHaveAttribute('aria-checked', 'true');
});
