# p4-raisa · Journeys S2 and S4, usability session, Q and A cards · progress

## Built
- **Fixes in my modules (no open issues existed for legal, threat, ladder or privacy):**
  - **Privacy, withdraw each hand-over:** `/app/privacy` lists every hand-over (recipient, date). Withdraw asks for confirmation, then calls Sara's `DELETE /api/referral/handovers/{id}` (404 counts as already gone). The withdrawn id is kept in the partner record `case.ext.partner.withdrawn`, so this screen and the hand-over card agree, and the row shows "Withdrawn". The note "We cannot recall what a recipient already holds" stays.
  - **Ladder:** the hub tile moves from order 30 to 35 (no tie with spread).
  - **Threat Bangla:** the add button now says "আপনার জানানো", the same as the core `survivor_reported` label.
- **Journeys (Playwright, mobile 390 and desktop 1440):**
  - `e2e/scenario-s2.spec.ts` (demo beats 1 and 2): the title is "Notes"; QuickExit then Back never shows intake, and sessionStorage is cleared; unlock; a shared phone folds block and secure into "Later"; a WhatsApp threat from `@demo_ex_partner` is sealed; it is added to the registry as Survivor-reported with evidence `message` / `threat`; no image upload and localhost only.
  - `e2e/scenario-s4.spec.ts`: the paid card shows "not your fault" and 16236; the plan fires R5 and R13 and the "why" sheet lists both; the lawyer pack prints the R13 line (CSA s.25, PCA s.8(2), [3][4]).
- **Usability (NFR-6):** `docs/qa/usability.md` holds the consent line, the task card (bn and en), the facilitator steps, and empty tables. **Results pending:** Raisa types them after the 11:00 session; Claude has written no time, quote or observation.
- **Q and A cards:** `docs/qa/cards.md`, 26 cards, one per row of spec 10.2. Each has the live proof, the backing test, and two lines from proposal section 24 with its [n].
- **Bangla read-through of others' modules** (issue drafts in `dt-scratch`, because `gh` is not installed; to be filed by Raisa):
  - `bug(monitor)`: the brand "DeepTrace" is in 3 `/app` strings (still open from P3).
  - `bug(demo)`: beat 5 says আপস; the legal screens say মধ্যস্থতা.
  - `bug(pack)`: `print.cover.for` যার → যাঁর; `print.edge.observed_forward` → "ফরোয়ার্ড হতে দেখা গেছে".
  - Dashboard: no change needed.

## Step-1 walk on `main`
All teams' Playwright specs ran on `main`. The 4 failures (dashboard stats, the hand-over) came from an orphaned old uvicorn worker still answering on port 8000 without the new routes. With it stopped, they pass. So there are no real bugs, but there is a tip for everyone: `reuseExistingServer` reuses whatever answers on 5173 or 8000, so stop old servers before `npm run e2e`.

## Tests
- **Vitest:** `privacy/lib/handover.test.ts` (3): ok records the withdrawal; 404 counts as withdrawn; a network error records nothing.
- **Playwright:** `scenario-s2` 2/2, `scenario-s4` 2/2 (mobile and desktop).

## Screenshots
`img/privacy-{390,1440}-{bn,en}.png`: the server card with one fictional hand-over and its Withdraw button. No horizontal scroll at either width.

## Hand-off to P5
- Type the usability results into `docs/qa/usability.md`; then each stuck point becomes a fix (legal, threat, ladder, privacy) or an issue for its owner.
- File the three Bangla issue drafts; read the new privacy Bangla aloud.
- The cards follow the proposal; check each live proof once more on the demo laptop.
