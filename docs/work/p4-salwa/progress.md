# p4-salwa progress: Journey S6, homepage refresh, fixes (Fri 11 Dec 2026)

## Scenario spec `e2e/scenario-s6.spec.ts`
Green on mobile (390) and desktop (1440), about 15 s each. Watched throughout by `assertOnlyLocalhost` and `assertNoImageUpload` on every tab.

| Step | Route | Action | Asserted |
|---|---|---|---|
| 1 | `/app/plan` | Load S6 (Nabila) | The university committee step (R8) and the platform report step |
| 2 | `/app/handover` | University committee, 72 h, consent, Send | Nothing pre-selected; POST keys are only caseCode, expiresInHours, recipient, summary; recipient `university_committee` |
| 3 | `/partner/h/<token>` (second tab) | Acknowledge as "Committee desk" | No picture on the partner page; the first tab shows the acknowledgement with Simulated; then Withdraw |
| 4 | `/app/seal` | Seal the fictional screenshot | The "Sealed · time" chip |
| 5 | `/app/monitor` | Opt in (public feed, 30 days, in-app), open the match, Add to my case | Manual by default; 3 potential matches; +1 link item (`source: monitoring`, no blob), +1 Observed entry, +1 node, +1 custody `match_approved`, no edge (no map yet); the other 2 alerts stay pending |
| 6 | `/dashboard` (new tab) | Open it | The k-banner; no `money_demand × closed_by_survivor`; every n ≥ 10; no horizontal scroll |

## Homepage
- **How it works:** shows the real app at every step.
  - 7 screens of fictional S1, in Bangla at 390 px, captured with `capture_screens.mjs` and encoded with `to_webp.py`.
  - Stored in `modules/home/assets/screens/`: 11 to 24 KB each, 128 KB in total, lazy-loaded below the fold.
  - Each has alt text in bn and en.
- **Weight:** the homepage JS chunk went from 19.94 kB to 20.00 kB (6.21 to 6.34 kB gzipped).
- **Screenshots** (each looked at): `img/home-how-{en,bn}-{390,1440}.png`.

## 7-beat presenter run (real P3 screens, 1440 px, dev server, scripted)
- **Run 1:** 3.1 s of machine time for all 9 steps plus beat 7's opt-in and approve.
- **Run 2:** 2.9 s.
- Each step opens in about 0.2 to 0.35 s, and the monitor flow takes about 0.6 s. The rest of the 2 minutes is the presenter speaking.
- Nothing in `demo` slows it down.
- The Step 1 walk found no broken screen and no console errors.

## Lighthouse (11 Dec 2026, Lighthouse 12.8.2 CLI, mobile, headless, offline `npm run demo` build)
| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` | 48 | 100 | 100 | 50 |
| `/app` | 56 | 100 | 100 | 45 |

**Below 90, the top failing audits:**
- **Performance:**
  - First Contentful Paint: 7.0 s on `/`, 5.7 s on `/app`.
  - Largest Contentful Paint: 7.8 s and 6.2 s.
  - Speed Index.
- **Causes**, both in core:
  - The demo server sends no text compression (about 600 KB to save).
  - One 876 KB main bundle, of which about 450 KB is unused on these pages.
- **SEO:** `is-crawlable`, `meta-description` and `robots-txt`. These are the deliberate `noindex` and neutral `index.html` (spec 6.5), so not fixed.
- **Nothing to fix in my modules.** The issue below goes to Taeen.

## Bugs
- **Fixed in my modules:** none were open (Salwa, 11 Dec). The homepage placeholder was replaced, as the brief asked.
- **Opened for others:** an issue draft for Taeen, to be filed by Salwa because there is no `gh` here:
  > **bug(core): demo build is slow on mobile Lighthouse (FCP 7.0 s): no gzip and one 876 KB main bundle**
  > Lighthouse 12, mobile, `npm run demo`: Performance 48 on `/`, 56 on `/app`.
  > - `uses-text-compression` saves about 600 KB: the API static serving sends no gzip.
  > - `unused-javascript` saves about 450 KB: `index-*.js` is 876 KB, because of eager module discovery.
  >
  > Expected: gzip on the static files, and route chunks split so `/` and `/app` load less JS first.

## Left, with reason
- The pilot email is still the placeholder; there is no real address yet (Salwa). It needs one before the pitch.

## Hand-off for Phase 5 (Saturday sweeps)
- **S6** needs the real seal model (up to 60 s timeout). It withdraws its hand-over, so it leaves nothing on the server.
- **Homepage screens:** if a screen changes, re-run `node ../../docs/work/p4-salwa/capture_screens.mjs <dir>` (dev server on) from `apps/web`, then `to_webp.py`.
- **Lighthouse:** run it again after Taeen's compression fix. Use the same command, with Playwright's Chromium as `CHROME_PATH`.
