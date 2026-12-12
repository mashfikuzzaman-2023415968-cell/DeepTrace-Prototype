// Recaptures the seven "How it works" phone screens of the homepage from the Quiet Dawn UI (D21). Same scenario,
// routes, language and size as docs/work/p4-salwa/capture_screens.mjs (fictional S1, Bangla, 390 x 844 at DPR 2,
// pictures blurred, Simulated badges and the prototype ribbon visible). The one change is how a screen is judged
// ready: the URL changed, the old page's h1 has left (page transitions keep both briefly), the h1 is translated
// text (not a raw key while a module's strings load), main is fully faded in, and no loader is showing.
// Needs `npm run dev`. Run from apps/web:  node ../../docs/work/redesign-quiet-dawn/capture_how.mjs <outDir>
// Then encode:  python docs/work/p4-salwa/to_webp.py <outDir> apps/web/src/modules/home/assets/screens
import { chromium } from '@playwright/test';

const out = process.argv[2];
if (!out) throw new Error('usage: capture_how.mjs <outDir>');
const BASE = 'http://localhost:5173';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/app`);
await page.evaluate(() => localStorage.setItem('dt.lang', 'bn'));
await page.reload();
await page.waitForFunction(() => '__dt' in window);
await page.evaluate(() => window.__dt.loadScenario('s1-fake-page'));

const shotId = await page.evaluate(async () => {
  const path = '/src/core/store/index.ts';
  const { caseStore } = await import(/* @vite-ignore */ path);
  return (await caseStore.listEvidence()).find((e) => e.kind === 'screenshot' && e.sha256).id;
});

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
  await page.evaluate((p) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await page.waitForFunction((p) => {
    if (location.pathname !== p) return false;
    const h = document.querySelectorAll('h1');
    if (h.length !== 1 || !/[ঀ-৿]/.test(h[0].textContent ?? '')) return false; // one h1, in Bangla
    const main = document.querySelector('main');
    for (let el = h[0]; el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).opacity !== '1') return false;
    // A TraceLoader is a role=status whose label ends in "…" (signals: "এই ফোনেই ফাইলটি পড়া হচ্ছে…").
    return !!main && ![...main.querySelectorAll('[role="status"]')].some((s) => (s.textContent ?? '').trim().endsWith('…'));
  }, path, { timeout: 30_000, polling: 200 });
  await page.waitForTimeout(1200); // the last staggered reveals and the signals planes settling
  await page.screenshot({ path: `${out}/${step}.png` });
  console.log(step, path);
}
await browser.close();
