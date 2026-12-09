# p4-sara: progress, Friday 11 December 2026

Slice "Journey S5, fixes". Join-up day: no new feature, no new screen, no new string.

## Scenario spec: `e2e/scenario-s5.spec.ts` (S5, Joya; demo beats 3 and 5)
One journey, at 390 px (mobile) and 1440 px (desktop). `assertNoImageUpload` and `assertOnlyLocalhost` watch both
tabs, and there is no horizontal scroll on any screen.

| Step | Route | Action | Asserted |
|---|---|---|---|
| 1 | `/app/spread/link` | paste and seal 412, 77, 1305; "Find related"; add `facebook.com/fake.page.demo` by hand | "1 new post added"; "Added to the map" |
| 2 | map | "See the map" | exactly 5 nodes and 4 edges: observed_forward ×2, matching_copy ×1, survivor_reported ×1; `demo_city_updates/1311` present; `demo_night_feed/58` absent; every node inside the screen width |
| 3 | `/app/plan` | none | R10 banner; the steps in the order of spec 5.1 (platform_report, pcsw_pack, s40_route, family_card, authorisation); the s.40 card (Cyber Tribunal, 16699) links to `/app/law/csa-40` |
| 4 | `/app/authorisation` | "Do it for me" on the authorisation step | the page opens with its heading "Written authorisation (CSA s.40)" |
| 5 | `/app/handover` | PCSW, 72 h, consent, Send | nothing preselected; the POST body has only the 4 keys, with no `data:`, blob or PIN |
| 6 | `/partner/h/:token` (second tab) | Acknowledge | no img, video or canvas; the first tab shows the ack with the Simulated badge in under 30 s |
| 7 | `/app/handover` | Withdraw | DELETE 204, so the run leaves nothing on the server |

**Result:** green on both viewports, then green again with `--repeat-each 2` (4 of 4). No step failed in another
person's module, so no `test.fixme` and no issue were needed.

## Bands and clustering (no tuning)
- `HAMMING_LIKELY` and `HAMMING_POSSIBLE` are still 10 and 14, in `core/hash/constants.ts`, `telegram` and
  `monitoring`.
- T-PHASH (`seal/fixtures/pairs.test.ts`): the same distances as the P1 calibration. Original to re-encode is 0, to
  a light crop 2, to a heavier crop 12, to a screenshot of a screenshot 26; unrelated pictures are 26 to 42.
- T-CLUSTER and T-EDGES pass: 90 of 90 Vitest tests in `seal`, `spread` and `partner`.
- Beat 3 matches spec 5.3 exactly (the S5 spec above).

## Sealing speed (`/app/seal`, the fixture `original.png`, real model)
Measured with Playwright's Chromium (headless) at 390×844, against the dev server, 3 runs each. Times run from the
file being chosen to "Seal" being enabled (the on-device check), then from Seal to the sealed chip.

| | check | seal | total |
|---|---|---|---|
| Cold (fresh browser, model not loaded) | 4.97 / 5.91 / 9.03 s | 0.08 / 0.11 / 0.11 s | **5.1 / 6.0 / 9.1 s** |
| Warm (second picture, same page) | 0.41 / 0.82 / 0.47 s | 0.06 / 0.09 / 0.10 s | **0.47 / 0.91 / 0.57 s** |

**Why a cold seal is over 5 s:**
- Downloading the 4.7 MB of model files takes about 25 ms on localhost.
- Once the model is loaded, the first check plus hashing takes 0.46 to 1.0 s (measured with the pick delayed 20 s).
- The rest is the classifier library building the model and starting TensorFlow in the browser. That happens inside
  the pre-bundled third-party code (`public/models/nsfw`), not in my code.
- The seal screen already starts loading the model as soon as it opens (`SealPage.tsx`). So in real use the time a
  person spends in the file picker overlaps with it, and the run above (pick at once) is the worst case.
- Headless Chromium draws without a GPU, so a phone or laptop with one should be faster. The P5 real-phone pass will
  tell.
- No change made: the fix is not small, and it is not in my code.

## Bugs
- **Fixed in my modules:**
  - CP-6 carry-over: `referral` uses core `get_db` again (commit `P4: referral: back to core get_db (CP-6)`). All API
    tests pass, including the 80 parallel polls.
  - D-P8 is resolved by CP-6 (D-Q2 in `decisions.md`).
- **Issues:** none open for `seal`, `spread` or `partner` today (only #19, closed in P2).
- **Opened for others:** none. The morning walk of `/demo` (7 beats, 9 steps, at 1440 px) landed every step with no
  console error.
- **Noticed, not filed:** in beat 7, `/app/monitor` opens on "Manual". The "three months later" alert presumably
  needs opt-in monitoring first; that is for its owner's S6 spec and the P5 demo run to confirm.

## Prototype limits (documented, not built; D-P5, D-P10, D-Q3)
- **No partner login.** Prototype limit: anyone who opens `/partner` sees every hand-over. In a pilot, only verified
  partner staff would sign in and see only their office's cases (proposal 14.4), and no real case is sent before
  that.
- **Partner actions are keyed by the hand-over id.** Prototype limit: this is the same id the survivor withdraws with.
  In a pilot the partner side would act by its link token only.
- **Outcome rows are not tied to a hand-over.** Prototype limit: in a pilot, outcomes would be recorded per hand-over.

## Hand-off note for Phase 5 (Saturday sweeps)
- **Zero-image sweep (p5-sara):**
  - `scenario-s5.spec.ts` already runs S5 with both assertions on both tabs.
  - `zero-image.spec.ts` can reuse its beat-3 steps and its hand-over steps.
  - The referral table stores summary text only; `test_summary_is_stored_as_text_only` proves there is no BLOB column.
- **Running specs on a fresh `npm ci`:**
  - Vite re-optimises dependencies on its first lazy import and reloads the page, which locks the vault.
  - The S5 spec warms the map module first.
  - Any new spec that opens the seal or map screens on a cold cache should do the same.
  - The root fix is in the frozen `apps/web/vite.config.ts` (`optimizeDeps.include: ['@xyflow/react']`), so it is a
    contract-patch request for Taeen. Once it lands, the warm-ups in `p2-sara.spec.ts` and `scenario-s5.spec.ts` can go.
- **The real-phone pass:** time a cold seal there and compare it with the numbers above.
