# DeepTrace prototype: instructions for Claude Code

DeepTrace is a Bangla-first, free, no-install web app (PWA) for survivors of image-based abuse in Bangladesh.
"Seal it. Prove it. Get help." Demo and pitch: Mon 14 Dec 2026. Four builders, one slice each per phase, each on
their own branch `pN/<person>` (for example `p2/sara`). Only Taeen merges to `main`.

## Start of every session
1. Read this file, then `DEEPTRACE_BUILD_SPEC.md` sections 0 to 5 and your slice brief in section 8
   (use `grep -n` and read ranges; do not load the whole spec).
2. First session of the project only: read all of `docs/proposal/DeepTrace_Proposal.md` and write a 12-bullet
   summary to `docs/work/p0-<person>/concept.md`. Later sessions read that summary plus the proposal sections your brief names.
3. `git fetch origin`, check `git branch --show-current` is `pN/<person>`, run `npm run setup:check`.

## Plan mode first, every time
- Enter plan mode at the start of the slice and again before each extra module in it. Write the plan to
  `docs/work/<slice>/plan.md` (skills loaded, files, contracts used, screens at 390 and 1440 px, strings, tests,
  risks, order) and wait for the person's approval before writing code.
- Deviations: one line in `docs/work/<slice>/decisions.md`. Progress and screenshots: `docs/work/<slice>/progress.md`.
- Finish: `npm run check`, `npm run own`, then open a PR with the template. Nothing else counts as done.

## Skills
- Frontend: load `deeptrace-ui` first, then `frontend-design`. `deeptrace-ui` wins any conflict.
- All code: `ponytail` at full level (smallest complete change; a test only for logic that could embarrass us live).
- Before the PR: `code-review` (low) and `simplify`. API slices also `security-review`. Visual checks: browser tools at 390x844 and 1440x900.

## Hard rules
- No image pixels are stored outside the device. The API takes JSON only, 64 KB at most, with one exception (CP-14): `POST /api/analysis/image` takes an image only with the consent header, at most 5 MB, analyses it in memory and stores nothing. Never weaken the guard further.
- AI output is an indicator, never a verdict: three states, a band, reasons; never a percentage, "fake", "real", "authentic", "abusive", "creator" or "original source". Earliest observed is never the creator.
- Fail closed: classifier unsure or erroring means blur. Wrong PIN shows nothing. Rule cannot run means show helplines.
- Never invent a statistic, law section or phone number. Use only the proposal and keep its [n] reference.
- Demo data is fictional and non-explicit. Simulated things carry the Simulated badge.
- Never say an image is "real" or "fake". Never "your fault", "victim", "perpetrator" or "dangerous". Never ask for or infer legal name, ID, gender or precise location.
- Every visible string goes through i18n in both `bn` and `en`. Bangla is the default in `/app`. Digits via `core/ui/format`.
- Every question has Skip or Not now. No pre-ticked consent. Images blurred by default. No autoplay, no push notifications.
- No analytics, trackers, CDNs or remote fonts. In the demo the network panel shows only localhost.
- Age answer is never stored; the child path writes nothing.
- Mobile first: design at 360 to 430 px, 44 px targets, no horizontal scroll, QuickExit always visible.

## Stay in your lane (this is what keeps merges conflict-free)
- Touch only the paths of your slice in `ownership.yaml`. `npm run own` must say OK.
- `apps/web/src/core/**`, `apps/api/app/core/**`, `shared/**`, `scripts/**`, root configs and lockfiles are frozen.
- Never edit another module. Share data through `caseStore`, `case.ext[<yourModule>]`, events, or another module's
  `api` export (`getModuleApi`). Routes are fixed in `core/routes.ts`: replace your placeholder pages, add no routes.
- No new dependencies. If something is missing, stop and ask the person to request a contract patch from Taeen (additive only).
- Found a bug in someone else's module (in a P5 sweep too): open an issue titled `bug(<module>): ...` (for Bangla copy, with the corrected `bn` and `en` strings); do not fix it. Its owner fixes it the same day.

## Commands
- `npm run dev` web :5173 + API :8000. `npm run check` your slice. `npm run own` ownership. `npm run lint:spec` yaml lint.
- `npm run demo` build and serve everything on :8000 (offline). Demo PIN `2468`; in dev,
  `window.__dt.loadScenario('s1-fake-page')` loads a fictional scenario.

## Code style
- TypeScript strict, React function components, Tailwind with tokens (no raw hex in modules). Use `core/ui` primitives;
  build variants inside your module. Short docstring on every export, comments for the why. The person must be able to
  explain every line to the jury. Commit as `pN: <what>`, push daily.
