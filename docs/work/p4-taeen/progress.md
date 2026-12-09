# p4-taeen progress: Journeys S1 and S3, fixes

## 09:30 full run on `main` (CP-6 merged)
`npm run check:all`: ESLint and tsc clean, Vitest 305 passed, Playwright 100 of 102 passed. The 2 failures were not app bugs:
- Both hit the 60 s timeout inside the shared `loadScenario` helper, waiting for `window.__dt`. The trace shows Chrome aborting the app's module requests with `net::ERR_NETWORK_CHANGED`, so `main.tsx` never finished loading.
- The cause is on the build machine. Four containers of another local Docker project are in a restart loop, and each restart creates and removes a network interface (`ip monitor`). Chrome cancels in-flight requests on every network change, localhost included.
- This explains every "load flake" since Phase 2.
- **Bug list per owner: none.** No issues were opened; no failure reproduced in any module.

## Scenario specs (both viewports)
- `scenario-s1.spec.ts`: 2 tests × 2 viewports, green. Minutes 0 to 4 by taps only (the PIN is the only thing typed); minutes 5 to 9 on the seeded S1 case. Nothing in other modules failed.
- `scenario-s3.spec.ts`: 3 tests × 2 viewports, green. "Yes" and "Not sure" both reach the child path; every IndexedDB store is empty; no age answer is in web storage; loading S3 creates no case.

## Fixed in my modules
- **entry:** S3 found a transient 8 px sideways scroll at 390 px. The intake step's 24 px slide-in widened the page while it animated, which shows as a jiggle on phones. Fixed with `overflow-x-clip` on the step container (`components/Step.tsx`); sticky bars are unaffected.
- **pack:** the hub tile moved from order 50 to 55, so it no longer ties with partner. `/app/pack` with no active case now goes to the hub instead of showing a skeleton forever.

## Hand-off for Phase 5
- The Saturday sweeps should run with the other Docker project stopped, or flakes return; see above.
- S1 and S3 are the journeys for beats 4 to 7 and the child path; `demo.spec.ts` (P5) can reuse their steps.
