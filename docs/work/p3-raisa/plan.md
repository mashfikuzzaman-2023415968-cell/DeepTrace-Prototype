# p3-raisa · Escalation ladder and privacy controls · plan

## In five lines
1. The survivor sees what happens next after reporting: the four-step ladder with check times, the check-ins, and a calm "Police refused?" route. She can also see what is kept where, withdraw what the server holds, and delete everything.
2. `/app/ladder` is demo beat 7 (S5, police refused, a simulated partner reply). `/app/privacy` answers jury questions Q-A8 and Q19 (delete-all, live).
3. Data, all through `caseStore`:
   - **Reads:** `getLadder`, `listCheckIns`, `getActiveCase`, `getMonitoring`, `listHandovers`.
   - **Writes:** `setLadder`, `setCheckIns`, `updateCase({ controlAfter })`, `updateTriage({ policeRefused: true })` (so rule R7 and the s40 route reach the plan), `setMonitoring` (withdraw).
   - `wipeAll` for delete-all.
4. Taeen's hub and pack, and Salwa's dashboard, read the ladder (`ladder:updated`) and `controlBefore` / `controlAfter`.
5. Plan mode runs twice: **part A, the ladder** (this approval), then **part B, privacy** (a second approval before its code).

## Skills
- `deeptrace-ui`, read from the repo.
- `frontend-design` and `ponytail` are not installed, so I follow CLAUDE.md's wording of them.

## Carry-over (first)
1. **Hand check of numbers and links:** this needs your own calls and clicks. If you haven't done them, I skip it and remind you at the end of the day. I flip nothing myself.
2. **Validate before saving to the registry:** `threat/lib/store.ts` calls `getModuleApi('registry')?.validateEntry(draft)` before `upsertRegistry`. If there are errors, it throws, and the threat page's existing error line shows. One test.
3. **Salwa's monitor Bangla:** read, and an issue drafted (`dt-scratch/issue-monitor-bangla.md`; `gh` is missing). The brand name appears in 3 strings.
   - Optional: `legal` rebuilds the plan on `monitoring:changed`.

## Part A · ladder (`modules/ladder/**`)
**Files:**
- `lib/ladder.ts`, pure:
  - `STEPS`: the 4 ids, in order, with check times (`24h`, `48-72h`, `7d`, none).
  - `withDefaults(steps)`: when `getLadder()` is empty, all four are `not_started`.
  - `setStatus(steps, id, status, now)`: `in_progress` sets `checkAt` = now + the step's check time.
  - `policeRefused(steps)`: `pcsw_complaint` becomes `escalated` with `note: 'police_refused'`.
  - `offered(steps)`: the first step that is not done, after one that is done, skipped or escalated.
  - `scheduleCheckIns(case, now)`: 24h, 72h, 7d and 14d; `state: 'scheduled'`, `simulated: true`, the channel from `case.contact`, nothing else.
  - `simulateReply(steps)`: sets `simulatedReply` (an i18n key) on the active step.
- `lib/ladder.test.ts` (T-LADDER):
  - The default state.
  - Police refused writes `escalated` plus `police_refused` and offers `s40_tribunal`.
  - `in_progress` sets `checkAt`.
  - Check-ins have exactly the CheckIn keys (no content).
- `pages/LadderPage.tsx`; `module.ts` (hub tile "What happens next", order 30); i18n.

**Screen `/app/ladder` (390 first; 1440 is the 720 px column):**
- Header "What happens next" and the line "These time checks are our design, not legal deadlines." (proposal 10.4).
- A vertical timeline of 4 cards, joined by a line. Each card shows:
  - a number and a title;
  - a status chip with words (Not started, In progress, Done, Skipped, Escalated);
  - "Check at 24 h" (or "Check by {date}" once started);
  - a "What happened?" button that opens a Sheet with status chips and Not now.
- The **offered** step has a primary-soft border and "Your next step". Step 4 links to `/app/law/csa-40` and offers NLASO 16699 (from the legal directory).
- Step 3 has a "Police refused?" button. It asks for confirmation in a Sheet, marks the step escalated, sets `triage.policeRefused`, then opens `/app/authorisation`.
- **Partner reply:** the button "Simulate partner reply" (with the Simulated badge) shows a reply card on the active step, also badged. The texts are fictional and content-free (for example "PCSW: complaint received. Reference DEMO-0412").
- **Check-ins:** a list of 4 rows (24 h, 72 h, 7 d, 14 d) with their dates, "Scheduled", the Simulated badge and "No details of your case are ever in a check-in."
- **Control:** "How in control do you feel now?" as chips 1 to 5 with Skip, saved as `controlAfter`. It then shows "Before: 2 · Now: 4", with no judgement and no score of the person.

**Strings (bn / en, draft for the read-aloud):**
- hub.title: এরপর কী হবে / What happens next · hub.body: রিপোর্টের পর ধাপে ধাপে, কখন কী দেখবেন। / Step by step after a report, and when to check.
- title: এরপর কী হবে / What happens next · design: এই সময়গুলো আমাদের নিজেদের নকশা, আইনের সময়সীমা নয়। / These time checks are our design, not legal deadlines.
- step.platform_report: প্ল্যাটফর্মে রিপোর্ট / Platform report · step.stopncii: StopNCII হ্যাশ / StopNCII hash · step.pcsw_complaint: পিসিএসডব্লিউ বা পুলিশে অভিযোগ / PCSW or police complaint · step.s40_tribunal: সাইবার ট্রাইব্যুনালে ধারা ৪০-এর অভিযোগ / s.40 complaint to the Cyber Tribunal
- check.24h: ২৪ ঘণ্টা পর দেখুন / Check after 24 h · check.48-72h: ৪৮ থেকে ৭২ ঘণ্টা পর দেখুন / Check after 48 to 72 h · check.7d: ৭ দিন পর দেখুন / Check after 7 days · checkBy: {{d}}-এর মধ্যে দেখুন / Check by {{d}}
- status.not_started: শুরু হয়নি / Not started · in_progress: চলছে / In progress · done: শেষ / Done · skipped: বাদ দেওয়া / Skipped · escalated: পরের ধাপে / Escalated
- next: আপনার পরের ধাপ / Your next step · update: কী হলো? / What happened? · refused: পুলিশ অভিযোগ নেয়নি? / Police refused? · refusedBody: তাহলে আইনজীবী বা ১৬৬৯৯-এর সাহায্যে সরাসরি সাইবার ট্রাইব্যুনালে যাওয়া যায় (ধারা ৪০)। / Then a complaint can go straight to the Cyber Tribunal with a lawyer or 16699 (s.40). · refusedGo: অনুমতিপত্র তৈরি করুন / Prepare the authorisation
- reply.simulate: অংশীদারের উত্তর দেখান (সিমুলেটেড) / Simulate partner reply · reply.<step>: fictional texts
- checkins.title: খোঁজ নেওয়া / Check-ins · checkins.none: কোনো খোঁজ-খবরে আপনার কেসের বিবরণ থাকে না। / No check-in ever carries details of your case. · at.24h, at.72h, at.7d, at.14d · scheduled: নির্ধারিত / Scheduled · channel.none: যোগাযোগ নয়: অ্যাপ খুললে দেখবেন / No contact: you will see it when you open the app
- control.q: এখন পরিস্থিতির ওপর আপনার কতটা নিয়ন্ত্রণ আছে বলে মনে হয়? / How in control do you feel now? · control.hint (same as the hub's) · control.before: শুরুতে / At the start · control.now: এখন / Now

**Tests (Playwright, `e2e/p3-raisa.spec.ts`, both viewports):**
- S5: the ladder shows step 3 `escalated` and step 4 offered.
- "Police refused" leads to `/app/authorisation`.
- Control 1 to 5 is saved as `controlAfter`.
- No horizontal scroll.

## Part B · privacy (`modules/privacy/**`), sketched now and planned again before its code
- Three layers on `/app/privacy`, each a card:
  - **On this phone, locked with your PIN:** answers, sealed evidence, plan, registry, ladder.
  - **On the server:**
    - Time receipts: the server signs the time and keeps nothing. This is true; I read the receipts router.
    - Hand-over summaries: withdrawing them needs an endpoint that doesn't exist yet, so it is cut.
    - The monitoring watchlist, only while monitoring is on: **Withdraw** calls `DELETE /api/monitoring/watch/{watchId}`, then turns it off.
  - **Never collected:** pictures, PIN, names.
- The PIN note.
- **Delete everything:** typing "DELETE" or "মুছুন" enables the danger button, which calls `wipeAll()` and then `navigate('/app', { replace: true })`.
- T-WIPE (Vitest on fake-indexeddb): after delete-all, every one of the 14 tables is empty.
- e2e: delete-all returns to `/app`, and `caseStore` reads empty.

## Risks
- Writing `triage.policeRefused` changes the plan (R7, the s40 route). That is intended and announced by `triage:updated`.
- The hand-over withdraw endpoint doesn't exist (cut line).
- In e2e, `wipeAll` deletes the database while the page is open. Dexie reopens on the next use, so that is fine.

## Order
1. Carry-over 2.
2. The ladder: lib and tests, page, e2e, screenshots.
3. Plan B approval.
4. Privacy.
5. Docs.
6. Review.
7. Check and own.
8. Push.

## Cut line (13:00)
Check-in channel detail; withdraw per item (keep Delete everything).
