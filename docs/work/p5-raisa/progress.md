# p5-raisa · Safety checks, Bangla review · progress

## Step-1 walk on `main` (phase-4 + PR #36)
The 7 beats were opened from the `/demo` launcher at 390 and 1440 px (Playwright, Claude). Every step reaches its
route, with no console error and no horizontal scroll. On a laptop the sidebar groups the screens into the three stages,
and "এটি কীভাবে কাজ করে" opens the guide. What looked rough went into the checklist or became issues (below).

## Spec: `apps/web/e2e/safety.spec.ts` (mobile 390 and desktop 1440)
- **(a) Nothing is on by default.** Checked on `/app/handover`, `/app/privacy`, `/app/monitor` and `/app/signals/:id` (S1).
  - Hand-over: no recipient, no duration, consent off. Not now sends nothing.
  - Monitor: starts on "manual", which is monitoring off. The opt-in sheet has no source and no duration, and notifications are off; Not now keeps monitoring off.
  - Signals: "include in pack" starts off.
- **(b) Every intake question has a Skip that works.** Covered: start (danger), age, the PIN screen's contact question, situation (four questions) and wish. A single-choice question may start only on its neutral answer: Neither, Prefer not to say, Not sure, No contact. The age answer is never stored.
- **(c) Pictures are blurred unless the check said `safe`.**
  - The list shows only `safe` thumbnails, and one tap hides them all.
  - A `safe` picture is shown small (at most 224 px) with a Hide button.
  - The same picture marked `unsure` is blurred, shows its warning, and has no Show button.
- **(d) Plurality, in Bangla and in English:**
  - S4 (a man): 16236, then the plan sextortion_mode, threat_path, seal_evidence, pcsw_pack.
  - S3 (a minor): nothing is stored, and the child path shows 1098.
  - S5 (gender-diverse): the plan platform_report, pcsw_pack, s40_route, family_card, authorisation, and 16699 is shown.
  - S2 (shared phone): opens on the neutral "Notes" screen; the plan is threat_path, seal_evidence, pcsw_pack.
  - On every screen checked: no banned word, no blame, and in English no gendered pronoun.
- **Result:** 22/22 passed (`npm run check`: `check OK for p5-raisa`).

## Bugs
- **Mine:** no open issue for legal, threat, ladder or privacy. Two questions on `/app/plan` wait for the readers (`bangla-review.md` section 4).
- **Filed for others** (Saturday sweep protocol; #43 is in "Whole app" below):
  - #41 `bug(monitor)`: the brand "DeepTrace" in 3 `/app` strings (spec 6.5); suggested `must`.
  - #42 `bug(entry)`: the PIN screen's contact question has no Skip chip; suggested `should`.
- **Earlier wording drafts** (demo আপস, pack যাঁর / observed_forward, entry child lines, monitor title): never filed. They are in `bangla-review.md` section 3 and get filed only if the two readers agree.

## Manual checks
- **Bangla review aloud** (Raisa and a second native reader): **pending**. The checklist is `bangla-review.md`; decisions are typed there afterwards, exactly as said.
- **Usability results** (`docs/qa/usability.md`): **pending**. Raisa types them.
- **Q and A cards:** all 26 checked by Claude against the proposal.
  - Every number in an answer appears in the proposal.
  - 20 answers carry [n] references.
  - Q-A13, Q-N1, Q-N7, Q14 and Q21 follow proposal section 24 word for word; it cites sections there, not [n].
  - The ReportLab card cites spec D-1 and D-2.
  - None needs "ask Taeen".

## Whole app (Step 2b.6)
- **`npm run check:all`** stops at ESLint with "The command line is too long". That is #39, already open for core, and not caused by this branch.
- **The same steps run by hand:**
  - `npx eslint src e2e`: OK.
  - `tsc`: OK.
  - Vitest: 316/316.
  - pytest: 134 passed.
  - Playwright, every spec, both projects: 140 passed, 4 skipped, 2 failed.
- **The 2 failures are one test:** `p0-taeen.spec.ts` "every route renders" on mobile and desktop, a timeout.
  - It walks 44 routes inside a 60 s limit. Alone on desktop it passes in 57.5 s at `phase-4`, 59.8 s on `main` and 59.5 s on this branch.
  - With both projects running, it runs out of time at whichever route is in flight (`/app/threat/safety` once, `/app/threat/accounts` the next time).
  - This branch changes no app code, so it is not mine. Filed as #43 for Taeen.

## Review
- `/code-review low`: no findings. Outside the spec, the diff is documentation only.
- `/simplify` (four reviewers), applied:
  - `readCase` reads only the part asked for.
  - One language setup.
  - The visibility filter uses `checkVisibility()`.
  - The blur is checked by its CSS filter, not a class name.
  - The word lists are merged.
- `/simplify`, skipped:
  - Reading the neutral labels from the i18n JSON (explicit text reads better in a test).
  - Changing the 224 px limit (spec 14 rem).
  - A shared setup for (a) and (c).
- Still 22/22.

## Screens
No screen changed on this branch (no app code), so there are no new screenshots. My screens match `main`.

## Hand-off for Sunday's rehearsal
- Watch `/app/monitor` (beat 7): until #41 is merged, its intro still names the brand.
- Run `safety.spec.ts` again after the 18:00 merge; it checks only behaviour, so wording fixes cannot break it.
