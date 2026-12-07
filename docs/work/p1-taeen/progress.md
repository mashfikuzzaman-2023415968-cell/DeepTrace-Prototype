# p1-taeen progress (Tue 8 Dec)

## Built
- All 10 entry screens, in Bangla and English, at 360 to 1440 px (screenshots in `img/`, 390 and 1440, bn and en).
- S0 looks like an empty Notes page; Open goes to unlock (PIN exists) or start.
- Danger first (999, 109 tap-to-call), under-18 check with the child path that writes nothing, PIN chosen twice,
  case code shown, tap-only situation and wishes (tap order kept), hub with next step, tiles, control rating,
  lock now and delete-all with confirmation. Idle lock at 2 minutes; the QuickExit mark is cleared on unlock and Open.

## Tests
- Vitest: triage mapping (4), T-LOCK, T-CHILD (+ the child page never imports the store).
- Playwright `p1-taeen.spec.ts`, both projects: S0 to hub with the saved triage checked, wrong PIN, child path,
  QuickExit from S3 then Back lands on unlock, idle lock redirect (browser clock). 10/10.

## Cut
- Caseworker-call offer on `/app/danger`; contact-channel chooser (default none).

## Hand-off for Phase 2
- Modules add a hub tile with `hubTiles` in their `module.ts` (strings in their own namespace).
- `legal` plan steps show as "Your next step" once `caseStore.setPlan` has run.
