# p3-raisa · Escalation ladder and privacy controls · progress

## Built
- **Carry-over:**
  - **Hand check (Thu 10 Dec):** Raisa confirmed all 6 numbers and every link. `phone_verified: true` is set on those 6 in `legal/data/services.yaml`, `verified_by_hand: true` in `threat/data/platforms.yaml`, and the results are in `docs/work/p3-raisa/phone-check.md` (the p2 list stays as it was; p3 may write only its own folder).
  - **Threat:** `addSurvivorReported` runs `registry.api.validateEntry` first; a refused entry is never saved, and the page shows its existing error line.
  - **Legal:** the plan also rebuilds on `monitoring:changed`, so R16 shows at once.
  - **Salwa's monitor Bangla:** read. There is an issue draft: the brand name "DeepTrace" appears in 3 `/app` strings.
- **`/app/ladder` (demo beat 7):**
  - The four steps of proposal 10.4 as a timeline: platform report, StopNCII, PCSW or police, s.40 tribunal.
  - Each step has a status in words and a check time (24 h, 48 to 72 h, 7 d), with "These time checks are our design, not legal deadlines."
  - "What happened?" sets the status, and starting a step sets the date to check it.
  - The offered step is ringed as "Your next step". Step 4 links to the s.40 law card and calls legal aid 16699, taken from the legal directory.
  - **"Police refused?"** asks for confirmation, then escalates step 3 (`police_refused`), sets `triage.policeRefused` (R7) and opens `/app/authorisation`.
  - **"Simulate partner reply"** shows a fictional, content-free reply on the live step. It carries the Simulated badge, and so do the check-ins.
  - **Check-ins** at 24 h, 72 h, 7 d and 14 d are scheduled and content-free.
  - **"How in control do you feel now?"** offers 1 to 5 or Skip. The answer is saved as `controlAfter` and shown beside `controlBefore`.
- **`/app/privacy`:**
  - **On this phone:** a list of what is locked there.
  - **On the server:** time receipts (signed, nothing kept); hand-over summaries (count, plus "we cannot recall"); the monitoring watch list (on or off, with **Withdraw**).
  - **Never collected:** pictures, PIN, names or addresses, location.
  - **PIN note:** a short PIN can be guessed.
  - **Delete everything:** type DELETE or মুছুন first. It calls `wipeAll()`, then the neutral `/app` with history replaced.
- **Hub tiles:** "What happens next" (order 30) and "Your privacy" (order 90).

## Cut
- Withdraw per hand-over: the referral API has no delete endpoint yet.
- Check-in channel detail.

## Tests
- **Vitest:**
  - **T-LADDER (6):**
    - the default ladder;
    - police refused gives escalated plus `police_refused`, with s40 offered;
    - check times;
    - the partner reply;
    - check-ins carry only CheckIn keys;
    - the S5 seed.
  - **T-WIPE (2):** all 14 tables are empty after Delete everything; only DELETE or মুছুন confirms.
  - **threat store (2):** a valid entry is saved; one the registry refuses is not.
- **Playwright `e2e/p3-raisa.spec.ts` (4 tests × mobile and desktop):**
  - S5: step 3 escalated, step 4 offered with s.40 and 16699, check-ins scheduled, the simulated reply.
  - Police refused leads to `/app/authorisation`, with the ladder and `triage.policeRefused` saved.
  - `controlAfter` is saved.
  - Privacy: the layers show; delete only after the word is typed; then `/app` with 14 empty tables and empty localStorage; Back does not return.
- No horizontal scroll.

## Acceptance
- [x] Delete everything leaves nothing in IndexedDB: the e2e test counts every table in the browser, and T-WIPE does the same in Vitest.
- [x] Both languages, at 390 and 1440 px.
- [ ] Raisa reads the new Bangla aloud once (`ladder/i18n/bn.json`, `privacy/i18n/bn.json`, plus `threat` `accounts.checkedByHand`).

## Screenshots (`img/`, each at 390 and 1440, bn and en: 8 files)
- `s5-ladder`
- `s5-privacy`

## Known issues
- The hand-over withdraw needs `DELETE /api/referral/handovers/{id}` from the referral slice. Once it exists, privacy can add a button per hand-over.
- `withdrawWatch` repeats the two steps of the monitor's `stop()`. If Salwa exports `stop` in her `api`, privacy can call it instead.

## Hand-off note for Phase 4
- Ladder: `caseStore.getLadder()` (with `withDefaults` all four are always there). Check-ins: `listCheckIns()`. Control: `case.controlBefore` / `controlAfter`.
- Scenario S5: the ladder opens with step 3 escalated and step 4 offered. For demo beat 7, press "Simulate partner reply".
- Delete everything: `/app/privacy`, type DELETE. The hub's "Delete everything" (entry module) uses the same `wipeAll()`.
