# p4-salwa plan: Journey S6, homepage refresh, fixes (Phase 4, Fri 11 Dec 2026, branch `p4/salwa`)

Copied to `docs/work/p4-salwa/plan.md` as the first step after approval.

## Context
Phase 4 is join-up day: no new features. My job:
- Prove S6 (Nabila, the university case) end to end.
- Replace the homepage's placeholder phone screens with the real app.
- Record a Lighthouse baseline.
- Re-time the 7-beat presenter run now that every P3 screen has merged.

State at the start:
- The Step 1 walk of all 9 beat steps from `/demo` (dev, 1440 px) landed every step on its real screen, with no console errors.
- No open issues for my modules (Salwa, 11 Dec).
- The pilot email stays a placeholder (Salwa); I remind her at the end of the day.

## Skills
- **`deeptrace-ui`**: for the HowItWorks change.
- **`ponytail`**: not installed. Smallest complete change, by hand.
- **Before the PR**: `code-review low` and `simplify`. There is no API change today, so `security-review` runs only if one becomes necessary.

## 1. `e2e/scenario-s6.spec.ts` (S6 `s6-university`, Nabila, both projects)
- **Watching:** `assertOnlyLocalhost` and `assertNoImageUpload` on both tabs.
- **Fixture:** Nabila seals the fictional S1 screenshot. S6's only evidence is a link with no pHash, so without a sealed picture no watch is created and no alert can ever come. Live-sealing `core/demo/img/s1-screenshot.png` gives `A_origin` (the lock-file recipe says "a live seal of that picture"), which the simulated feed matches as `feed_A_match`. This is a decision, recorded in `decisions.md`.

Steps:
1. **Load and plan.** `page.goto('/app')` → `loadScenario(page, 's6-university')` → `goInApp('/app/plan')`.
   - **Assert:** the step `[data-testid="step-committee"]` is visible (rule R8), next to the platform report and pcsw pack steps. I check the exact step id against `legal/data/rules.yaml` when I write the spec.
2. **Hand-over.** `goInApp('/app/handover')`.
   - **Assert:** nothing is pre-selected.
   - Choose **University committee** and 72 h, turn on consent, then Send.
   - **Assert:** the POST body keys are only `caseCode`, `expiresInHours`, `recipient` and `summary`, with `recipient: 'university_committee'`.
3. **Partner tab.** Open the one-time link in a new tab.
   - **Assert:** the partner page has no picture.
   - Acknowledge with "Committee desk".
   - **Assert:** the first tab shows the acknowledgement with the Simulated badge (by polling).
   - Then Withdraw, so the test leaves nothing on the server, the same way the p3-sara spec cleans up.
4. **Seal.** `goInApp('/app/seal')` → pick `s1-screenshot.png` → wait until Seal is enabled (up to 45 s, the real model) → Seal.
   - **Assert:** the "Sealed · …" chip is shown.
5. **Monitor.** `goInApp('/app/monitor')`.
   - **Assert:** Manual is the default.
   - Opt in: Simulated public feed, 30 days, In-app, then Start.
   - **Assert:** the notice and exactly 1 alert.
   - Open the review and tap Add to my case.
   - **Assert, read through `caseStore`:** +1 evidence item (`kind: 'link'`, `source: 'monitoring'`, no blob), +1 registry entry (`observed`), +1 node, +1 custody entry `match_approved`, and the alert is `approved`.
   - **Assert:** no edge, because S6 has no map node to anchor to. This is the documented P2 decision, kept by Salwa today; the spec says why in a comment.
6. **Dashboard.** `page.goto('/dashboard')`.
   - **Assert:** the k-banner text, no `money_demand:closed_by_survivor` group, every n ≥ 10, and no horizontal scroll.

If a step fails in someone else's module: open the issue `bug(<module>): …` (you file it, since I have no `gh`; I draft the text), mark the step `test.fixme('#n')`, and never touch their files.

## 2. Homepage: real screens in HowItWorks (`modules/home`)
- **Capture:** a capture script `docs/work/p4-salwa/capture_screens.mjs`, kept so the shots can be made again.
  - Playwright Chromium, 390×844, DPR 2, Bangla, S1 loaded through the dev `__dt`.
  - Seven screens, one per step:
    1. `/app/danger`, safe entry
    2. `/app/situation`
    3. `/app/evidence/<S1 screenshot id>`, with the picture blurred as the app shows it
    4. `/app/signals/<id>`
    5. `/app/plan`
    6. `/app/handover`
    7. `/app/ladder`
  - Viewport-only shots. The prototype ribbon and the Simulated badges stay visible.
- **Encoding:** to WebP with Pillow, already in the API venv. Quality 70, about 360 px wide, aiming for 25 KB or less each. Saved to `apps/web/src/modules/home/assets/screens/s1.webp … s7.webp`.
- **`PhoneFrame.tsx`:**
  - Takes `src` and `alt`, and shows the image in the existing frame (`object-cover object-top`, `loading="lazy"`, `decoding="async"`, width and height set so there is no layout shift).
  - The frame grows from `w-24` to `w-28 md:w-36`, so the screen is readable. It stays hidden below `xs` as today.
  - The "Screen preview" placeholder and its now-unused `how.preview` key go.
  - The comments are updated.
- **`HowItWorks.tsx`:** maps the step to its image (imports through Vite) and `t('how.<s>.alt')`.
- **i18n:** a new `how.s1.alt … how.s7.alt` in en and bn. Fix strings, which the brief allows ("a real alt text in both languages"). Each one plainly describes the screen, for example "The plan screen: three steps in order".
- **Weight:** compare `npm run build` output of the home chunk and assets before and after, and record it in `progress.md`.

## 3. Lighthouse baseline
- Lighthouse is not installed, and there is no CDP equivalent, so I cannot measure it myself.
- I build and serve `npm run demo` and ask Salwa to run Chrome DevTools → Lighthouse (mobile) on `http://localhost:8000/` and `/app`, and give me the scores: Performance, Accessibility, Best practices, SEO.
- I record exactly what she reports, and never a number that was not measured. If something is low and it is in my `home` module, I fix it (`should`).

## 4. 7-beat run with the real screens
- A scripted timing run of `/demo` at 1440 px, twice, recorded in `progress.md`.
- Each beat's on-screen action is included: QuickExit and back with the PIN, find related, the s.40 scroll, Simulate partner reply, and monitor opt-in → approve.
- Salwa does the spoken run by hand. Anything slow in `demo` gets fixed; anything slow elsewhere becomes an issue.

## Bug list (my modules)
| # | Item | Priority |
|---|---|---|
| — | No open issues (Salwa). The Step 1 walk found nothing broken. | — |
| 1 | HowItWorks placeholder "Screen preview" instead of the real app (the brief's item) | must |
| 2 | Re-check `/demo`, `/dashboard`, `/app/monitor` and `/` at 390 and 1440 px in bn and en after merging main (screenshots); fix whatever is rough | should |

## Files
- `apps/web/e2e/scenario-s6.spec.ts` (new)
- `apps/web/src/modules/home/components/{PhoneFrame,HowItWorks}.tsx`
- `apps/web/src/modules/home/assets/screens/*.webp` (new)
- `apps/web/src/modules/home/i18n/{en,bn}.json`
- `docs/work/p4-salwa/{plan,decisions,progress}.md`, `capture_screens.mjs` and `img/`

## Risks
- **The real seal model takes 10 to 45 s** in headless Chromium with two workers. The step gets a generous timeout, and the spec runs with the two projects in parallel the same as the others.
- **The partner acknowledgement arrives by polling** (about 15 s), and the hand-over must be withdrawn so the server stays clean.
- **The homepage test (`home.test.tsx`) may assert the placeholder text.** I update my own test.
- **`npm run check` on `p4/salwa` runs my earlier specs too.** If something merged since then changed a screen they use, I fix the spec in my own files.

## Order of work
1. `scenario-s6.spec.ts`, then run it.
2. Capture the homepage screens and wire them in.
3. The 7-beat timing.
4. `npm run demo` and the Lighthouse request to Salwa.
5. Screenshots, docs, reviews, `check`, `own`, commits and the PR text.

## 13:00 cut line (never a `must`)
- Drop the scripted timing; Salwa times by hand.
- Drop the home weight comparison.
- Fewer alt-text refinements.

The S6 spec and the real screens are never cut.

## Verification
- `npx playwright test e2e/scenario-s6.spec.ts` green on mobile and desktop.
- `npm run check` prints "check OK for p4-salwa". `npm run own` prints "ownership OK for p4-salwa".
- Homepage screenshots at 390 and 1440 px in bn and en, each one looked at, in `docs/work/p4-salwa/img/`.
- Lighthouse scores as reported by Salwa. The 7-beat times are recorded.
