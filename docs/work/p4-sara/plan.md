# p4-sara "Journey S5, fixes": Phase 4 plan


## Context
Phase 4 is join-up day: no new features. My slice proves journey S5 (Joya) end to end and covers demo beats 3 and
5, plus my P3 hand-over. I fix my own modules (`seal`, `spread`, `partner`; APIs `receipts`, `telegram`,
`referral`). I check that the pHash bands and the beat-3 clustering have not drifted, and I time the seal.

Checked this morning:
- `main` is at `phase-3` plus CP-6; `p4/sara` was created from `origin/main`; setup OK.
- In `/demo`, all 9 beat steps land on their routes at 1440 px with no console error.
- My modules show nothing broken. The bar overlap on `/app/spread/link` was an artifact of the full-page screenshot:
  the real viewport is fine at 390 and 1440 px.
- `gh issue list`: no `bug(...)` issue exists yet, open or closed. The 09:30 list is not posted.
- CP-6 (`f6e1bca`) is merged: core `connect` now works across threads, in autocommit, with WAL.
- The bands are still `HAMMING_LIKELY` 10 and `HAMMING_POSSIBLE` 14, in `core/hash/constants.ts`, `telegram` and
  `monitoring`.

## Skills
- `deeptrace-ui` was read; it applies to any screen I fix.
- `ponytail` is not installed, so I apply its rules by hand, as in P1 to P3.
- `security-review` runs, because `referral` changes, an API.

## Bug list (my modules)
| # | What | Mark |
|---|---|---|
| B1 | CP-6 carry-over: `referral` goes back to core `get_db`. The per-endpoint `_db` context manager and the D-P8 workaround text are removed. | should |
| B2 | D-P5 and D-P10 are worded for the jury: "Prototype limit; in a pilot ..." (no partner login; partner actions keyed by the hand-over id). | should |
| B3+ | Every `bug(seal\|spread\|partner)` issue Taeen posts today: `must` first, one commit each (`P4: <module>: <fix> (#n)`), answered with the commit. | as tagged |

No `must` is known yet. If the S5 spec shows a failure in my modules, it is added here.

## Step 4a: CP-6 switch-back in `referral/router.py`
- Replace `_db` with a small dependency:
  `def _conn(conn = Depends(get_db)) -> Connection` purges expired summaries (one autocommitted UPDATE) and returns
  `conn`.
- Each endpoint takes `conn: Connection = Depends(_conn)` instead of `with _db(request)`.
- `_answer` is a single UPDATE, so it is still atomic under autocommit. The 409 race guard is unchanged.
- `test_concurrent_requests_never_fail` stays: it now proves CP-6. Its docstring is updated.
- All 41 referral tests must pass, plus core `test_db_concurrency.py`.
- D-P8 in decisions.md becomes "resolved by CP-6 (P4)". The note in the module docstring goes.

## Step 4b: `apps/web/e2e/scenario-s5.spec.ts` (both viewports)
One test, as one journey. `assertNoImageUpload` and `assertOnlyLocalhost` watch both tabs, and
`assertNoHorizontalScroll` runs at each screen.
1. Warm the lazy map module, as `p2-sara.spec.ts` does (the dev-server reload guard).
2. `loadScenario('s5-police-refuse')` → `goInApp('/app/spread/link')` → h1 visible.
3. Paste and seal 412, 77 and 1305 → "Find related" → status "1 new post added".
4. Add `https://facebook.com/fake.page.demo` by hand → "Added to the map".
5. Open "See the map" and assert:
   - exactly 5 `map-node` and 4 `map-edge`;
   - `data-label`: observed_forward ×2, matching_copy ×1, survivor_reported ×1;
   - node `demo_city_updates/1311` present, no `demo_night_feed` node;
   - every node inside the viewport width.
6. `goInApp('/app/plan')` and assert:
   - the `r10-banner` is visible;
   - the `step-s40_route` card has the Cyber Tribunal (s.40) title, the 16699 line, and a link to `/app/law/csa-40`;
   - a `step-authorisation` card is visible;
   - the order of steps equals the scenario's `expectedSteps` (platform_report, pcsw_pack, s40_route, family_card,
     authorisation).
7. Click "Do it for me" in `step-authorisation` → URL `/app/authorisation`, heading "Written authorisation (CSA s.40)"
   (bn: ধারা ৪০).
8. `goInApp('/app/handover')`: the P3 round trip, with S5's summary.
   - PCSW, 72 h, consent → Send. The POST body has only the 4 keys, with no `data:`, blob or PIN.
   - The partner tab opens the link, shows no img, video or canvas, and acknowledges.
   - The first tab shows the ack with the Simulated badge in under 30 s.
   - Withdraw → 204, so nothing is left in the dev DB.
- Selectors are by role and accessible name in bn|en regexes. Test ids are the existing ones only (`map-node`,
  `map-edge`, `r10-banner`, `step-*`, `handover-card`, `handover-link`, `partner-handover`, `ack`).
- A step that fails in someone else's module (legal) → an issue `bug(legal): ...` and `test.fixme` with its number
  there. I never edit their files.
- Acceptance: green twice in a row (`--repeat-each 2`, or two runs) on both projects.

## Step 4b.2: bands and clustering unchanged (no tuning)
- Vitest `seal/fixtures/pairs.test.ts` (T-PHASH) and `spread` T-CLUSTER/T-EDGES are green.
- The S5 spec above shows beat 3 still matches spec 5.3.
- `grep` shows 10 and 14 unchanged. Any drift → tell Sara; no retune.

## Step 4b.3: sealing speed
- A throwaway Playwright script in the scratchpad (not committed), at 390×844 in Chromium, on `/app/seal` with the
  real model and the fixture picture `seal/fixtures/original.png` through the real file input.
- **Cold**: a fresh browser context, with the model not cached. **Warm**: a second seal in the same page. 3 runs
  each.
- I time from file chosen to the "check done" state, and from Seal to "sealed". The numbers go in `progress.md`.
- If a cold seal is over 5 s, I split the time into model download and parse, the first `classify`, and hashing.
  I fix only if the cause is small and in my code (for example, starting the model load earlier on `/app/seal`).

## Files I will touch (all in p4-sara or my own modules)
- `apps/api/app/modules/referral/router.py`
- `apps/api/tests/referral/test_referral.py` (docstring only)
- `apps/web/e2e/scenario-s5.spec.ts` (new)
- `docs/work/p3-sara/decisions.md` (D-P5, D-P8, D-P10 wording)
- `docs/work/p4-sara/{plan,progress}.md`, and `img/` if a screen is fixed
- Any `seal`, `spread` or `partner` file that a bug issue points to

## Risks
- The S5 spec on a cold Vite cache: the map warm-up is reused from P2, and generous timeouts are set on the first
  heading.
- Full-suite load: earlier phases' e2e flaked once under load. The spec keeps polling waits; I don't use hard sleeps.
- Legal copy changes during the day: regexes are taken from `legal/i18n` on `main`. If Raisa changes a string, I
  update my regex, not her file.
- The dev DB: the spec withdraws its hand-over. Any W50 outcome rows from screenshots are removed afterwards.

## Order
1. B1 (CP-6 switch-back) + pytest → commit `P4: referral: back to core get_db (CP-6)`.
2. B2 docs → commit.
3. `scenario-s5.spec.ts` → green twice on both viewports → commit.
4. Bands and clustering check; sealing-speed measurement.
5. **13:00 checkpoint.** Then the bug issues as they arrive (`must` first).
6. Screenshots of any fixed screen (390 and 1440, bn and en); `progress.md`; `/code-review low`, `/simplify`,
   `/security-review`; `npm run check`, `npm run own`; PR "P4 sara: Journey S5, fixes" by 16:30. Then stop.

## Cut line (13:00, never a `must`)
- The sealing-speed breakdown beyond the plain cold and warm numbers.
- B2 wording polish (the facts are already in decisions.md).
- If needed, `--repeat-each` on one viewport only.

## Verification
- `node scripts/py.mjs -m pytest -q apps/api` is green.
- `npx playwright test e2e/scenario-s5.spec.ts --repeat-each 2` is green on mobile and desktop.
- `npm run check` → `check OK for p4-sara`; `npm run own` → `ownership OK for p4-sara`.
