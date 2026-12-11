// Journey S6 (p4-salwa, spec 5.1 and 8.4): Nabila, 20, a picture shared in a campus group. Fictional data only.
// Plan with the university committee route (rule R8) → hand-over to the University committee, acknowledged in a
// partner tab → she seals the screenshot → opt-in monitoring → a simulated potential match → Add to my case (R16)
// → the institution dashboard shows the k-banner and no group under 10. Both viewports; nothing leaves localhost,
// no image is ever uploaded.
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario, signInPartner } from './helpers';

// S6 seeds only a link (no picture), so Nabila seals one live. This fictional abstract picture's pHash is A_origin
// (shared/demo-hashes.json: "a live seal of that picture"), which the simulated feed matches as feed_A_match.
const PICTURE = join(process.cwd(), 'src/core/demo/img/s1-screenshot.png'); // Playwright runs in apps/web

// The app may be in Bangla (the default) or English: every name matches either.
const COMMITTEE = /^(বিশ্ববিদ্যালয় কমিটি|University committee)$/;
const H72 = /^(৭২ ঘণ্টা|72 hours)$/;
const SEND = /^(পাঠান|Send)$/;
const BY_FIELD = /^(আপনার নামের প্রথম অংশ বা পদ|Your first name or role)/;
const ACK = /^(পেয়েছি জানান|Acknowledge)$/;
const WITHDRAW = /^(ফিরিয়ে নিন|Withdraw)$/;
const PICK = /ছবি বা স্ক্রিনশট বেছে নিন|Pick a picture or screenshot/;
const SEAL = /^(সিল করুন|Seal)$/;
const FEED = /পাবলিক ফিড|Public feed/;
const DAYS30 = /^(৩০ দিন|30 days)$/;
const IN_APP = /^(শুধু অ্যাপের ভেতরে|In-app only)$/;
const START = /^(নজর শুরু করুন|Start watching)$/;
const ADD = /^(আমার কেসে যোগ করুন|Add to my case)$/;

/** Watches a page for image uploads and off-site requests; returns one function that checks both. */
function watch(page: Page) {
  const noImage = assertNoImageUpload(page);
  const local = assertOnlyLocalhost(page);
  return () => { noImage(); local(); };
}

/** What the case holds, read in the page through caseStore (no reload: the session stays unlocked). */
const caseData = (page: Page) => page.evaluate(async () => {
  const path = '/src/core/store/index.ts'; // a variable, so TypeScript does not resolve this browser-side import
  const { caseStore } = await import(/* @vite-ignore */ path);
  const [evidence, registry, graph, custody, alerts] = await Promise.all([caseStore.listEvidence(), caseStore.listRegistry(),
    caseStore.getGraph(), caseStore.listCustody(), caseStore.listAlerts()]);
  return { evidence, registry, graph, custody, alerts } as {
    evidence: { id: string; kind: string; source: string; blobId?: string }[]; registry: { label: string }[];
    graph: { nodes: { id: string }[]; edges: unknown[] }; custody: { action: string }[]; alerts: { status: string }[];
  };
});

test('S6: committee route, hand-over to the committee, a monitoring match added to the case, anonymised dashboard', async ({ page, context }) => {
  test.setTimeout(150_000); // the real on-device model check before sealing, plus partner polling
  const checkSurvivor = watch(page);

  // 1. The plan carries the university committee route (R8), alongside the platform and police routes.
  await page.goto('/app');
  await loadScenario(page, 's6-university');
  await goInApp(page, '/app/plan');
  await expect(page.getByTestId('step-committee')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('step-platform_report')).toBeVisible();

  // 2. Hand-over to the University committee: nothing chosen for her, Send only after every choice and consent.
  await goInApp(page, '/app/handover');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await page.getByRole('radio', { name: COMMITTEE }).click();
  await page.getByRole('radio', { name: H72 }).click();
  await page.getByRole('switch').click();
  const posted = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/referral/handovers'));
  await page.getByRole('button', { name: SEND }).click();
  const body = (await posted).postDataJSON() as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual(['caseCode', 'expiresInHours', 'recipient', 'summary']);
  expect(body).toMatchObject({ recipient: 'university_committee', expiresInHours: 72 });

  // 3. The committee opens the one-time link in a second tab (no PIN, no picture) and acknowledges.
  const card = page.getByTestId('handover-card').first();
  const link = (await card.getByTestId('handover-link').textContent())!.trim();
  const partner = await context.newPage();
  const checkPartner = watch(partner);
  await partner.goto(new URL(link).pathname);
  await signInPartner(partner);
  await expect(partner.getByTestId('partner-handover')).toBeVisible({ timeout: 20_000 });
  await expect(partner.locator('img, picture, video, canvas, svg image')).toHaveCount(0);
  await partner.getByLabel(BY_FIELD).fill('Committee desk');
  await partner.getByRole('button', { name: ACK }).click();
  await expect(partner.getByTestId('partner-acked')).toBeVisible();
  const ack = page.getByTestId('ack');
  await expect(ack).toContainText('Committee desk', { timeout: 15_000 });
  await expect(ack.getByText(/সিমুলেটেড|Simulated/)).toBeVisible();
  // Withdraw, so the test leaves nothing on the server.
  await card.getByRole('button', { name: WITHDRAW }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: WITHDRAW }).click();
  await expect(card.getByRole('status')).toHaveText(/ফিরিয়ে নেওয়া হয়েছে|Withdrawn/);
  await partner.close();

  // 4. She seals the screenshot of the campus post on her phone (the real model runs first).
  await goInApp(page, '/app/seal');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: PICK }).click()]);
  await chooser.setFiles(PICTURE);
  await expect(page.getByRole('button', { name: SEAL })).toBeEnabled({ timeout: 60_000 });
  await page.getByRole('button', { name: SEAL }).click();
  await expect(page.getByText(/^(সিল করা|Sealed) · /)).toBeVisible();

  // 5. Monitoring: off by default; she opts in, one simulated potential match appears, she adds it to her case.
  await goInApp(page, '/app/monitor');
  await expect(page.locator('[data-mode="manual"]')).toHaveAttribute('aria-checked', 'true', { timeout: 20_000 });
  const before = await caseData(page);
  await page.locator('[data-mode="opt_in"]').click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('checkbox', { name: FEED }).click();
  await sheet.getByRole('radio', { name: DAYS30 }).click();
  await sheet.getByRole('radio', { name: IN_APP }).click();
  await sheet.getByRole('button', { name: START }).click();
  await expect(page.locator('[data-notice]')).toBeVisible();
  // Three potential matches: the feed's new post and the two S1 group copies, which S6's case does not hold yet.
  await expect(page.locator('[data-alert]')).toHaveCount(3);
  await page.locator('[data-alert]').filter({ hasText: 'demo.dhaka.talk' }).click();
  await page.getByRole('button', { name: ADD }).click();
  await expect(page.locator('[data-done="approved"]')).toBeVisible();

  // R16, read through caseStore: a link item (no picture), an Observed entry, a map node and custody match_approved.
  // No Matching copy edge: S6 has no map yet, so there is no earlier node to link to (p2-salwa decision; S1 has one).
  const after = await caseData(page);
  const added = after.evidence.filter((e) => !before.evidence.some((b) => b.id === e.id));
  expect(added).toHaveLength(1);
  expect(added[0]).toMatchObject({ kind: 'link', source: 'monitoring' });
  expect(added[0].blobId).toBeUndefined();
  expect(after.registry.length - before.registry.length).toBe(1);
  expect(after.registry.at(-1)?.label).toBe('observed');
  expect(after.graph.nodes.length - before.graph.nodes.length).toBe(1);
  expect(after.graph.edges.length - before.graph.edges.length).toBe(0);
  expect(after.custody.filter((c) => c.action === 'match_approved')).toHaveLength(1);
  expect(after.alerts.map((a) => a.status).sort()).toEqual(['approved', 'pending_review', 'pending_review']); // only her tap decides
  checkSurvivor();

  // 6. The institution dashboard: the privacy banner, and no group under 10 (the seeded group of 7 is absent).
  const dash = await context.newPage();
  const checkDash = watch(dash);
  await dash.goto('/dashboard');
  await expect(dash.locator('[data-k-banner]')).toBeVisible();
  const groups = dash.locator('[data-group]');
  await expect(groups.first()).toBeVisible();
  await expect(dash.locator('[data-group="money_demand:closed_by_survivor"]')).toHaveCount(0);
  for (const n of await groups.evaluateAll((rows) => rows.map((r) => Number(r.getAttribute('data-count'))))) {
    expect(n).toBeGreaterThanOrEqual(10); // the raw count, whatever digits the page shows
  }
  await assertNoHorizontalScroll(dash);
  checkPartner();
  checkDash();
});
