# p4-raisa · Journeys S2 and S4, usability session, Q and A cards · plan

## In five lines
1. **S2 journey:** `/app` "Notes" → QuickExit → Back (never intake) → unlock 2468 → `/app/threat` → shared phone folds alerting steps last → seal a threat → registry `survivor_reported`. That is demo beats 1 and 2.
2. **S4 journey:** `/app/threat` "already paid" shows 16236 [12] and "it is not your fault" → the plan carries R5 and R13 → the lawyer pack prints the R13 line [3][4].
3. **Usability (NFR-6):** `docs/qa/usability.md` is ready before 11:00. People run the session and Raisa types the results; Claude never fills a time or a quote.
4. **Q and A cards:** one per row of spec 10.2 in `docs/qa/`, with answers only from the proposal and its [n].
5. **Open issues:** none for legal, threat, ladder or privacy (read through the GitHub API; `gh` is missing). Step-1 findings are below.

## Skills
`deeptrace-ui` (read from the repo). `ponytail` is not installed, so I follow CLAUDE.md's wording of it.

## Scenario specs, step by step (both viewports)
**`e2e/scenario-s2.spec.ts`** (S2 `s2-threat-shared-phone`):
1. `/app`: the title is "Notes" and the Exit button is visible.
2. Load S2 and go to `/app/threat` in-app.
3. QuickExit: the URL is the stubbed weather page (google.com, answered locally). Back lands on `/app/unlock` or `/app`, never an intake screen. sessionStorage is cleared.
4. Unlock 2468 with the helper, then `/app/threat/prevent`:
   - `leave-now` is visible;
   - "Later, when it is safe" holds `block` and `secure`;
   - the "now" list has no `tstep-block` or `tstep-secure`.
5. `/app/seal?source=threat`: pick the S2 seed picture, open "Where did you see it?", account `@demo_ex_partner`, platform WhatsApp, Seal. The sealed chip is visible.
6. `/app/threat`: the offer for `@demo_ex_partner`. Add as Survivor-reported.
7. Read `caseStore.listRegistry()`: exactly one entry, `label: survivor_reported`, `username: @demo_ex_partner`; its evidence is `kind: message`, `source: threat`.
8. Check `assertNoImageUpload`, `assertOnlyLocalhost` and no horizontal scroll.

**`e2e/scenario-s4.spec.ts`** (S4 `s4-male-sextortion`):
1. Load S4, then `/app/threat`: `paid-card` shows "It is not your fault" and `tel:16236`.
2. `/app/plan`: the "why" sheet lists R5 and R13, and `caseStore.getPlan().firedRules` contains R5 and R13.
3. `/app/pack`: choose the lawyer variant, Select all, Preview. On `/app/pack/print`, the R13 line contains "CSA s.25" / "সাইবার সুরক্ষা আইন ধারা ২৫" and "PCA s.8(2)" / "ধারা ৮(২)".
4. Check `assertOnlyLocalhost` and no horizontal scroll.

## Bugs and carry-over (must / should)
- **must, privacy: withdraw each hand-over.** Sara's `DELETE /api/referral/handovers/{id}` is merged.
  - `privacy/lib/privacy.ts` gets `withdrawHandover(id)`: `api.del`, where 404 means already gone; the withdrawn id is recorded in `case.ext.privacy`.
  - The page lists each hand-over (recipient, date) with Withdraw and the "cannot recall" note.
  - One Vitest test.
- **should, ladder: hub order.** The tile moves from order 30 to 35, to stop the tie with spread.
- **should, threat Bangla:** "নিজে জানানো" becomes "আপনার জানানো", the core label for survivor_reported, so the button matches the label it shows.
- **should, Bangla issues for others:** drafts, because `gh` is missing.
  - `bug(monitor)`: the brand name appears in 3 `/app` strings (yesterday's draft, still unfixed).
  - `bug(demo)`: beat 5 says আপস ("compromise"); use মধ্যস্থতা, as the legal screens do.
  - `bug(pack)`: `print.cover.for` "যার" becomes "যাঁর"; `print.edge.observed_forward` "দেখা ফরোয়ার্ড" becomes "ফরোয়ার্ড হতে দেখা গেছে".
  - Dashboard: OK.
- **Bugs from the full e2e walk on `main`** (Step 1): listed when the run finishes; mine get fixed, others' become issue drafts.

## Docs
- `docs/qa/usability.md`:
  - the consent line, read aloud (bn and en);
  - the task card (bn and en): "Open the link. Find out what you can do next. Say aloud what you think.";
  - an empty timing table: R1 to R5, start, end, minutes, stuck at;
  - an empty observations list, and a line saying Claude fills nothing.
- `docs/qa/cards/*.md`, or one `docs/qa/cards.md` with one section per 10.2 row: the attack, the live proof route, the backing test, and a two-line answer quoted or condensed from proposal section 24 with its [n].

## Files
- **Mine to write:** `e2e/scenario-s2.spec.ts`, `e2e/scenario-s4.spec.ts`, `docs/qa/**`, `docs/work/p4-raisa/**`.
- **Mine to fix:** `modules/privacy/**`, `modules/ladder/module.ts`, `modules/threat/i18n/bn.json`.

## Risks
- Sealing in S2 loads the real on-device model, which is slow headless, so the test uses long timeouts (as p1-sara does).
- The S4 pack page may keep the scenario's saved choice, so I clear `ext.pack` first, as p3-taeen does.
- If a step fails in someone else's module: `test.fixme` with the issue draft number, plus a note.

## Order
1. Carry-over fixes.
2. The S2 spec.
3. The S4 spec.
4. `usability.md` (by 11:00).
5. Q and A cards.
6. Issue drafts.
7. Screenshots.
8. progress.md.
9. Review.
10. Check.
11. Push.

## 13:00 cut (never a must)
The Q and A cards beyond the first 12 rows; Bangla issue drafts for the pack.
