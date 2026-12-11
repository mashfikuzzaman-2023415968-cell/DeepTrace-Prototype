// p3-sara (spec 8.3, FR-8.2 to 8.4): the hand-over round trip at both viewports. S1 → consent screen (nothing
// pre-selected) → hand over to PCSW for 72 h → the partner opens the one-time link in a second tab and acknowledges →
// the first tab shows the acknowledgement (first name or role only, Simulated) by polling, within 30 s; then
// Withdraw deletes the server copy, so the test leaves nothing behind. No request
// from either tab carries an image or leaves localhost, and the partner page shows no picture at all.
import { expect, test, type Page } from '@playwright/test';
import { assertNoHorizontalScroll, assertNoImageUpload, assertOnlyLocalhost, goInApp, loadScenario, signInPartner } from './helpers';

const PCSW = /^(পিসিএসডব্লিউ|PCSW)$/;
const H72 = /^(৭২ ঘণ্টা|72 hours)$/;
const SEND = /^(পাঠান|Send)$/;
const WAITING = /অংশীদারের উত্তরের অপেক্ষায়|Waiting for partner/;
const BY_FIELD = /^(আপনার নামের প্রথম অংশ বা পদ|Your first name or role)/;
const ACK = /^(পেয়েছি জানান|Acknowledge)$/;
const WITHDRAW = /^(ফিরিয়ে নিন|Withdraw)$/;

/** Watches a page for image uploads and off-site requests; returns one function that checks both. */
function watch(page: Page) {
  const noImage = assertNoImageUpload(page);
  const local = assertOnlyLocalhost(page);
  return () => { noImage(); local(); };
}

test('hand-over to PCSW, acknowledged in a second tab, shown in the first', async ({ page, context }) => {
  const checkSurvivor = watch(page);
  await page.goto('/app');
  await loadScenario(page, 's1-fake-page');
  await goInApp(page, '/app/handover');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 });
  const started = Date.now(); // the round trip itself, not the dev server's first compile

  // Nothing is chosen for the person, and Send stays off until they choose everything and agree.
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await page.getByRole('radio', { name: PCSW }).click();
  await expect(page.getByTestId('will-receive')).toBeVisible();
  await expect(page.getByTestId('will-not-receive')).toBeVisible();
  await expect(page.getByRole('switch')).not.toBeChecked();
  const send = page.getByRole('button', { name: SEND });
  await expect(send).toBeDisabled();
  await page.getByRole('radio', { name: H72 }).click();
  await expect(send).toBeDisabled();
  await page.getByRole('switch').click();
  await assertNoHorizontalScroll(page);

  const posted = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/referral/handovers'));
  await send.click();
  const body = (await posted).postDataJSON() as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual(['caseCode', 'expiresInHours', 'recipient', 'summary']);
  expect(body).toMatchObject({ recipient: 'pcsw', expiresInHours: 72 });
  expect(JSON.stringify(body)).not.toMatch(/data:|blob|2468/);

  const card = page.getByTestId('handover-card').first();
  await expect(card.getByRole('status')).toHaveText(WAITING);
  const link = (await card.getByTestId('handover-link').textContent())!.trim();
  expect(link).toMatch(/\/partner\/h\/[\w-]{20,}$/);

  // The partner, in a second tab: no PIN, the summary only.
  const partner = await context.newPage();
  const checkPartner = watch(partner);
  await partner.goto(new URL(link).pathname);
  await signInPartner(partner);
  await expect(partner.getByTestId('partner-handover')).toBeVisible({ timeout: 20_000 });
  await expect(partner.getByTestId('summary-items')).toBeVisible();
  await expect(partner.locator('img, picture, video, canvas, svg image')).toHaveCount(0);
  await assertNoHorizontalScroll(partner);
  await partner.getByLabel(BY_FIELD).fill('Caseworker Mitu');
  await partner.getByRole('button', { name: ACK }).click();
  await expect(partner.getByTestId('partner-acked')).toBeVisible();

  // Back in the first tab: the acknowledgement arrives by polling, with the Simulated badge.
  const ack = page.getByTestId('ack');
  await expect(ack).toContainText('Caseworker Mitu', { timeout: 15_000 });
  await expect(ack.getByText(/সিমুলেটেড|Simulated/)).toBeVisible();
  expect(Date.now() - started, 'the round trip takes under 30 s').toBeLessThan(30_000);

  // Withdraw: the server copy is deleted (204), the card says so, and the partner's link now finds nothing.
  await card.getByRole('button', { name: WITHDRAW }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(/ফেরানো যায় না|cannot be recalled/);
  const deleted = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/api/referral/handovers/'));
  await dialog.getByRole('button', { name: WITHDRAW }).click();
  expect((await deleted).status()).toBe(204);
  await expect(card.getByRole('status')).toHaveText(/ফিরিয়ে নেওয়া হয়েছে|Withdrawn/);
  await partner.reload();
  await expect(partner.getByRole('alert')).toHaveText(/আর নেই|no longer exists/);

  checkSurvivor();
  checkPartner();
});
