// Captures the seven "How it works" phone screens of the homepage from the real app (p4-salwa).
// Fictional scenario S1 only, Bangla, 390 x 844 at DPR 2, exactly as the app shows them (pictures blurred by default,
// Simulated badges and the prototype ribbon visible). Needs `npm run dev` running (it uses the dev-only window.__dt).
// Run from apps/web:  node ../../docs/work/p4-salwa/capture_screens.mjs <outDir>
// Then encode to WebP:  apps/api/.venv/bin/python docs/work/p4-salwa/to_webp.py <outDir> apps/web/src/modules/home/assets/screens
import { chromium } from '@playwright/test';

const out = process.argv[2];
if (!out) throw new Error('usage: capture_screens.mjs <outDir>');
const BASE = 'http://localhost:5173';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
await page.goto(`${BASE}/app`);
await page.evaluate(() => localStorage.setItem('dt.lang', 'bn'));
await page.reload();
await page.waitForFunction(() => '__dt' in window);
await page.evaluate(() => window.__dt.loadScenario('s1-fake-page'));

// The S1 screenshot item: the one with a picture (sha256). Read through caseStore in the page, as the e2e specs do.
const shotId = await page.evaluate(async () => {
  const path = '/src/core/store/index.ts';
  const { caseStore } = await import(/* @vite-ignore */ path);
  return (await caseStore.listEvidence()).find((e) => e.kind === 'screenshot' && e.sha256).id;
});

/** One step of the homepage timeline and the app screen that shows it. */
const SCREENS = [
  ['s1', '/app/danger'],
  ['s2', '/app/situation'],
  ['s3', `/app/evidence/${shotId}`],
  ['s4', `/app/signals/${shotId}`],
  ['s5', '/app/plan'],
  ['s6', '/app/handover'],
  ['s7', '/app/ladder'],
];

for (const [step, path] of SCREENS) {
  // Client-side navigation keeps the vault unlocked (a full load would lock it again).
  await page.evaluate((p) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 20_000 });
  await page.waitForLoadState('networkidle'); // lazy chunks and fonts loaded; reduced motion means no entrance animation
  await page.screenshot({ path: `${out}/${step}.png` });
  console.log(step, path);
}
await browser.close();
