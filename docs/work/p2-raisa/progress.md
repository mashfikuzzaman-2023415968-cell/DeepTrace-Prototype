# p2-raisa · Threat response · progress

## Built
- **`/app/threat`, B1 and B3:**
  - Tap-only choices: threatens to share · wants money · wants more pictures · I already paid or sent.
  - "Already paid" shows "It is not your fault. The decision is yours." (Appendix C) and the Bangladesh Bank 16236 call button [12].
  - The seal card links to `/app/seal?source=threat` and shows how many threats are sealed.
  - Each account seen in a sealed threat gets the offer "Add as Survivor-reported". It goes through `caseStore.upsertRegistry` with exactly one label, `survivor_reported`.
- **`/app/threat/safety`, B2:**
  - 999 and 109 come first.
  - Then "Does this person live with you or use your phone?" (Yes / No / Skip), saved in `case.ext.threat.closeBy`.
  - "Yes" shows a calm note and a large "Leave quickly" button (QuickExit).
- **`/app/threat/accounts`, B4:**
  - Covers Facebook, WhatsApp, Telegram, Instagram, Messenger, Gmail and imo, each with 5 checks.
  - Every tick is saved in `case.ext.threat.checklist` and survives a reload.
  - Each item links to the platform's own help page, from `data/platforms.yaml`, and every link shows "To verify".
- **`/app/threat/prevent`, B5 and B6:**
  - A rule-based plan from `legal.api.route`.
  - The steps, in order:
    - do not pay or send more;
    - the 16236 step if paid;
    - keep the chat and stop replying;
    - seal;
    - block but do not delete;
    - report in the platform;
    - secure accounts;
    - StopNCII before anything is shared (adults with the original).
  - Under 18 the page shows only Take It Down, 1098 and 109.
  - With a shared phone, "block" and "secure" move into a folded "Later, when it is safe" section with a warning, and the exit is made large.
  - The legal routes are the fired law cards (CSA s.25, PCA s.8(2) and the others), PCSW 01320000888 and NLASO 16699, all with [n].
  - The report text is ready to paste, with Copy and a "Prepared" badge plus the Simulated badge.
- **Hub tile:** "Someone is threatening me" (order 15).
- **Fail closed:** if there is no legal api or the rules throw, the page shows only the helplines. A number missing from the directory drops the step; it is never guessed.
- **Carry-over:**
  - `phone-check.md`, for Thursday's calls.
  - The entry Bangla is read, and a draft issue is in the scratch folder: two fixes, `child.helpTitle` → পারেন and `child.c109` → the Appendix C line. Keep আপনি for minors.
  - `legal.api.service(id)` is added, so the threat screens take every number from `services.yaml`.

## Cut
Nothing. All seven platforms are built; the report text has one template, as the cut line allows.

## Tests
- **T-THREAT** (`lib/plan.test.ts`, 12 tests):
  - A shared phone hides `block` and `secure` and puts them last; "No" keeps them in order.
  - Paid gives tel 16236, and a B1 tap alone triggers sextortion mode.
  - Under 18 gives only the child items, and no original means no StopNCII.
  - PCSW and 16699 come from the directory.
  - Fallback works; a missing directory entry drops the step; phone labels keep their leading 0.
- **`e2e/p2-raisa.spec.ts`** (4 tests × mobile and desktop, 8 pass):
  - S2: threat → seal link → registry entry `survivor_reported` (WhatsApp, 2 evidence ids), then the folded later steps and the Leave button.
  - S4: shows 16236 on both screens.
  - Checklist ticks survive a reload, `unlock` and `goInApp`.
  - Safety shows 999 and 109.
  - No horizontal scroll anywhere.
- `npm run check`: "check OK for p2-raisa" (45 Vitest, 16 Playwright, including p1-raisa). `npm run own`: "ownership OK for p2-raisa".

## Acceptance
- [x] S2 and S4 run end to end in under 60 s at 390 px: each e2e run takes about 10 s.
- [x] Both languages work; there is no horizontal scroll at 390 or 1440.
- [ ] Raisa reads every new Bangla string aloud once (`i18n/bn.json`).

## Screenshots (`img/`, each at 390 and 1440, bn and en: 24 files)
- **S2:** `s2-threat`, `s2-threat-safety`, `s2-threat-accounts` (Facebook open), `s2-threat-prevent`.
- **S4:** `s4-threat`, `s4-threat-prevent`.

## Known issues
- The Instagram, Messenger and imo help links go to the general help page only; their article pages could not be read to confirm them.
- `LinkButton` in `components/bits.tsx` copies the look of core `Button`, because core does not export its classes. The checklist uses its own tick box rather than core `Toggle`, since a struck-through task list is not a switch.
- The registry offer appears when the survivor comes back to `/app/threat`, because Sara's seal page ends on the evidence view.

## Hand-off note for Phase 3
- `case.ext.threat`: `{ kinds?, paid?, closeBy?: 'yes'|'no', checklist?: Record<'platform.item', true> }`.
  - `isCloseBy(ext, triage)` and `wantsMoney(ext)` in `lib/store.ts` are the two rules; reuse them, don't rewrite them.
- B3 registry entries: `label: 'survivor_reported'`, `incident: 'threat' | 'money_demand'`, `includeIn: []` (packs are chosen by the person).
- Thursday 10 Dec:
  - Call each number in `phone-check.md`, then flip `phone_verified` in `legal/data/services.yaml`.
  - Hand-check each link in `threat/data/platforms.yaml`, then set `verified_by_hand: true`.
