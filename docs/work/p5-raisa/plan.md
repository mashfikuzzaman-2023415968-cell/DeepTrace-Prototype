# Phase 5 · p5-raisa · Safety checks, Bangla review

## Context
`phase5_raisa.md` (Sat 12 Dec): prove and polish, **no new features**. `main` = `phase-4` + PR #36 (73fdc5d). Branch `p5/raisa` cut from `origin/main`; `setup:check` all OK; `gh` installed and logged in (joe4ffs).
Step 1 walk (7 beats, 390 and 1440 px, via the `/demo` launcher): every step reaches its route, no console errors, no horizontal scroll. Sidebar groups 1 Seal it / 2 Prove it / 3 Get help; guide is the sidebar link "এটি কীভাবে কাজ করে".
Open issues: none `bug(legal|threat|ladder|privacy)`; only `bug(core)` #35 #37 #38 #39 (#39: `check:all` fails on Windows at ESLint, affects Step 2b.6).
This plan is copied to `docs/work/p5-raisa/plan.md` as the first commit after approval.

## Skills
`deeptrace-ui` (repo `.claude/skills/deeptrace-ui/SKILL.md`, read). `ponytail` is not installed (same as P4): I follow CLAUDE.md's wording of it (smallest complete change).

## 1. `apps/web/e2e/safety.spec.ts` (both projects, 390 and 1440)
Pattern: `e2e/scenario-s5.spec.ts` (helpers `loadScenario`, `unlock`, `goInApp`, `setLang`, `assertNoHorizontalScroll`, `assertOnlyLocalhost`; regex pairs `/^(bn|en)$/`; `expect` waits, no `waitForTimeout`). Each test is observation only.

**(a) Nothing on by default** (spec 9.4 Agency). Fresh S1, then for `/app/handover`, `/app/privacy`, `/app/monitor`, `/app/signals/:id` (the S1 screenshot id, found as `launch.ts` does):
- no `[role=switch][aria-checked=true]`, no `[role=checkbox][aria-checked=true]`, no `input:checked` (Toggle is Radix Switch; ChoiceChips use role checkbox or radio).
- radios: `/app/monitor` ModeCards start on `data-mode="manual"` (monitoring off). **Decision:** a checked radio is allowed only when it is the off choice; this follows `main` (`MonitorPage.tsx:25`, `useState<Mode>('manual')`), recorded in `decisions.md`.
- `/app/signals/:id`: "include in pack" switch is off (`contracts.ts:48` default false).

**(b) Skip or Not now works on every question.** Intake from a fresh `/app/start`: start (dangerQ), age, situation, wish each have Skip (`onSkip` in `StartPage`, `AgePage`, `SituationPage`, `WishPage`); clicking it moves to the next screen. `/app/danger` and `/app/pin` are not questions (Continue / set PIN) and are skipped by design. On the four (a) screens: every question block has Skip, Not now or Cancel and it leaves without saving (e.g. hand-over: Not now leaves `caseStore.listHandovers()` empty).

**(c) Previews blurred unless `safe`** (spec 6.3 rule 7, `seal/components/Picture.tsx`). All seeded pictures are `nsfw: 'safe'`, so:
- safe: on `/app/evidence/:id` the S1 picture is small (max-w-40 / md:max-w-56) and has a Hide button that hides it.
- not safe: in the test, set one seeded item to `nsfw: 'unsure'` through `caseStore` (data only, like `unlock` does through `session`), open it: no visible `<img>`, the warning shows, and the picture appears only after the tap to show.

**(d) Plurality** (spec 5.1, 9.4). Check the seeds first (`core/demo/scenarios.ts`): S4 `survivorGender: 'man'`, S3 `under18: 'yes'` and `triage: null`, S5 `'other'`, S2 `sharedPhone: true`. Then per scenario, in `en` and `bn`, on its opening screen and `/app/plan` (S3: `/app/age` then the child path):
- no banned words: `victim`, `perpetrator`, `dangerous`, `fault` except "not your fault"; `ভিকটিম`, `দোষ` except "দোষ নয়"; in `en` no gendered pronoun (`\b(she|her|he|his|him)\b`) for S3, S4, S5.
- right plan: S2 threat_path first; S4 sextortion_mode first and `tel:16236`; S5 s40_route and `tel:16699`; S3 child path (one step, its helpline). Numbers come only from spec 5.2 / the proposal, never typed by me.

A failing step in someone else's module → `test.fixme('#<n>')` + issue, never an edit to their files.

## 2. Bug list for my modules
| Item | Where | must/should |
|---|---|---|
| none open on GitHub | | |
| plan banner "মধ্যস্থতা (আপস)": keep "(আপস)"? decided in the aloud review | `legal` | should |
| S1 plan step 2 shows "হয়ে গেছে" and still "আমার হয়ে করুন" | `legal` PlanPage | should (fix only if the button is wrong per spec 8.1 FR-5; else leave) |
| whatever the aloud review and the spec find in legal, threat, ladder, privacy | mine | must/should as found |

## 3. Issues for others (Saturday sweep protocol, spec 2.2)
- Recheck yesterday's four drafts on today's `main`, file the ones still true: `bug(monitor)` "DeepTrace" in 3 `/app` strings (seen today in the monitor intro), `bug(demo)` আপস → মধ্যস্থতা, `bug(pack)` "যার জন্য" → "যাঁর জন্য" (seen today on `/app/pack/print`), `bug(entry)` draft.
- PR #36 Bangla nobody native read: `core.bn.json` `nav.*`, `guide.*`; `entry/i18n/bn.json` `home.where`, `home.guideTitle`, `home.guideBody`, `home.moreGroup`, `home.st.*`; `home/i18n/bn.json` `photoCredit`. Read aloud, file each correction as `bug(core|entry|home)` with key + `bn` + `en`.
- Each issue: `bug(<module>): <screen>, <what>, <expected>`; I send you the link.

## 4. People, not Claude
- **Bangla review aloud** (you + a second native reader), 390 px, `/`, `/app`, 7 beats, sidebar, guide. I write `docs/work/p5-raisa/bangla-review.md` (screen, route, keys to read, blank "decided" column) and afterwards type exactly what you two decided.
- **Usability results** (`docs/qa/usability.md`, table still empty): you type times and quotes; I format.
- **Q and A cards** (`docs/qa/cards.md`, 26 cards): I re-check each answer against the proposal and its [n]; any I cannot source gets "ask Taeen".

## 5. Files
New: `apps/web/e2e/safety.spec.ts`, `docs/work/p5-raisa/{plan,decisions,progress,bangla-review}.md`, `img/`.
Maybe: `docs/qa/cards.md`, `docs/qa/usability.md` (formatting), `modules/{legal,threat,ladder,privacy}/**` (review fixes, both `bn` and `en`).
Nothing in core, shared, scripts, other modules.

## 6. Timing
- **12:30 PR (13:00 merge):** plan, `safety.spec.ts` green (fixme where others fail), issues filed, `bangla-review.md` checklist, decisions.
- **17:30 (18:00 merge):** `git merge origin/main`; fixes from the review in my modules; cards sourced; screenshots of fixed screens (390/1440, bn/en) in `img/`; progress.md.

## 7. Risks
- #39 `check:all` fails on Windows: run it, and if it fails at ESLint, show it fails the same way on clean `main` and report it to Taeen (not mine).
- Stale servers on 5173/8000 break e2e: stop them first.
- First-load Vite reload locks the vault (Sara's note): warm the lazy imports as `scenario-s5.spec.ts` does.
- Banned-word regex false positives ("not your fault"): exclusions above; any match is read by a person before filing.

## Verification
`npx playwright test e2e/safety.spec.ts` (both projects) green; `npm run check`, `npm run own` (`ownership OK for p5-raisa`), `npm run check:all` once; screenshots looked at; `/code-review low` and `/simplify` before the PR.
