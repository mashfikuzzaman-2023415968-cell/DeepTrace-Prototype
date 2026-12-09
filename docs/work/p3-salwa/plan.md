# p3-salwa plan: Presenter launcher and institution dashboard (Phase 3, Thu 10 Dec 2026, branch `p3/salwa`)

Copied to `docs/work/p3-salwa/plan.md` as the first step after approval.

## Context
On Monday the presenter has about 2 minutes to run the 7 beats of spec 10.3 across S2, S5 and S1. Today `/demo` and `/dashboard` are placeholders, and `stats` has no route.

- **`/demo`**: one launcher. Each beat is one click (load the scenario, then deep-link), so the only thing the presenter types is the PIN.
- **`/dashboard`**: FR-10.2. Anonymised outcome counts for institutions, with groups under 10 hidden.

The work comes in three parts:
1. Carry-over fixes in my P1 and P2 modules.
2. `/demo`, which is the first plan-mode block.
3. The dashboard and the stats API, which are the second block.

## Skills
- **`deeptrace-ui`**: loaded first; it wins any conflict.
- **`frontend-design` and `ponytail`**: not installed. I follow them by hand.
- **`dataviz`**: guidance for the two bar charts, within the deeptrace tokens.
- **Before the PR**: `code-review low`, `simplify` and `security-review` (on the stats API).

## 4a. Carry-over (allowed by `ownership_check.py` phase 2–3 carry-over)
1. **Pilot email.** Asked on 10 Dec. Salwa chose to keep the placeholder, so nothing changes and there is no commit for it.
2. **`modules/monitor/lib/monitor.ts` `approve`.** Build the registry draft before any write, then call `getModuleApi('registry')?.validateEntry(draft)`.
   - If that returns errors: throw `RegistryRejected`. Nothing is written (no alert status, evidence, registry, node, edge or custody), and the alert stays `pending_review`.
   - `MonitorReviewAlertIdPage` gains a `catch` that toasts the existing failure wording. I reuse the monitor string pattern and add `review.failed`: "Could not add it now. Nothing was saved." in en and bn.
   - One Vitest test: stub the registry API through `vi.spyOn` on `getModuleApi` so it returns `['url']`. `approve` must then reject, the evidence, registry and graph lists stay empty, and the alert stays pending.
3. **CP-5 font fix.** Checked: it is on `origin/cp/5` but not merged into main. I report it to Taeen; there is nothing for me to change.

## 4b-1. `/demo` (public shell; `noindex` is already global in `index.html`)
**Files:** `modules/demo/`:
- `pages/DemoPage.tsx` (default export kept)
- `lib/beats.ts`
- `lib/beats.test.ts`
- `lib/launch.ts`
- `i18n/{en,bn}.json`

**`lib/beats.ts`**: pure data.
- `BEATS`: an array of `{ n: 1..7, steps: Step[], pointKey }`, where `Step = { scenario?: ScenarioId, route: string, labelKey }`.
  - A step with `scenario` loads it fresh.
  - A step without it keeps the current case (the "then" part of beat 7).
- The beats:
  1. S2 `/app`
  2. S2 `/app/threat`
  3. S5 `/app/spread/link`
  4. S1 `/app/signals/:id`
  5. S1 `/app/plan`, then S5 `/app/plan`
  6. S1 `/app/pack/print`
  7. S1 `/app/ladder`, then (same case) `/app/monitor`

**`lib/launch.ts`**: `launch(step)`.
- If the step has a scenario, `await loadScenario(step.scenario)` from `@/core/demo/seed`. This wipes, seeds and unlocks with 2468.
- It then resolves `:id`. For signals, that is the first evidence item from `caseStore.listEvidence()` with `kind: 'screenshot'` and a `sha256`: the S1 `shot`, which is deterministically `no_indicators` per the p2-taeen hand-off.
- It returns the concrete path. The page does `navigate(path)`, a client-side route change, so the vault stays unlocked. Nothing uses `window.__dt`, so it works in the offline `npm run demo` build.
- Failure (for example, a core seed that cannot be found): a toast "Could not load this scenario", and the presenter stays on `/demo`.
- After a full reload the vault locks. Each beat reloads its own scenario, so only a "then" step can meet the lock screen, and there the presenter types 2468. That is the only typing.

**Page layout:**
- At 390 px it is one column. At 1440 px it is a 1200 px container: the beat strip as a 7-column grid on top, and the scenario cards as a 3×2 grid below.
- **Header:** `PageHeader` "Demo launcher" and the subtitle "Fictional scenarios for the presentation. Nothing here is a real person."
- **Presenter strip "7 beats · about 15 s each":**
  - Each beat has a numbered chip, a one-line "land the point" (my own i18n string), and one Button per step, for example "Go · S2 /app".
  - A hint line says "Keys 1–7 start a beat". Keydown 1–7 runs the beat's first step; the handler is ignored while focus is in an input.
- **Scenario cards (6):**
  - Persona name and age from `SCENARIOS[id].persona`, read from data, never hard-coded.
  - The story in one line and "What to show" (my i18n, all fictional).
  - The opening route.
  - A **Load** button: `loadScenario`, then `navigate(opensAt)`.
  - S3 (child path) has no PIN line.
- **Reset demo:** a danger-outline button that opens a `Dialog`.
  - It shows: "Wipes this browser's demo case. Demo PIN: 2468". The PIN stays in ASCII digits, because that is what the presenter types.
  - Confirm runs `caseStore.wipeAll()` and shows a toast.
- **Presenter checklist** (`Accordion`, plain text, nothing interactive):
  - Offline build: `npm run demo` on :8000.
  - The "Prototype · fictional data" ribbon is visible.
  - The DevTools network panel shows only localhost.
  - Chrome at 110 % zoom.
  - The backup video is on the laptop and on USB.
- **Strings:** about 45 keys (beat points, scenario stories and show-lines, checklist, reset, errors), with Bangla drafts for Raisa's read-through.

## 4b-2. `/dashboard` (PartnerShell, the dark workbench)
**Files:** `modules/dashboard/`:
- `pages/DashboardPage.tsx`
- `lib/stats.ts`
- `components/BarChart.tsx`
- `i18n/{en,bn}.json`

**`lib/stats.ts`**:
- `fetchStats()` calls `api.get<StatsRow[]>('/stats/anonymised')`.
- `totalsBy(rows, 'caseType'|'outcome')` sums the visible groups only.

**Page:**
- **Header:** `PageHeader` "Outcomes across partner institutions", with the badges `StatusBadge` "Mock data" and `SimulatedBadge`.
- **k-banner** (`role="note"`, info panel): "Groups under 10 are hidden to protect privacy (k at least 10)."
- **Numbers band:** three big numbers in accent on night (cases shown, case types, outcomes). They animate with `countUp` from `core/theme/motion.ts`, with `reduced` taken from `useMotion().reduced`.
- **Chart 1, "By case type":** horizontal CSS bars.
  - Bar width is proportional; the colour is `bg-accent` on night.
  - Every bar has its text label on the left and the `num()` value at the bar end.
  - Rendered as `<ul>` with `aria-label`, so nothing relies on colour alone.
- **Chart 2, "By outcome"** (on the cut line): the same component.
- **Table "Case type × outcome":** the full grid of visible groups, a fallback for screen readers. Hidden groups are simply absent; no "<10" text.
- **States:**
  - Loading: `Skeleton`.
  - Error: `EmptyState` "Could not load the numbers" with a Retry button.
- **Footnote:** "Fictional pilot data, Sep to Dec 2026. No case or person can be identified." Labels come from i18n `caseType.*` and `outcome.*`.

## 4b-3. API `stats` (read-only)
- **`apps/api/app/modules/stats/router.py`**: `GET /anonymised` → `list[StatsRow]`. It runs:
  ```sql
  SELECT case_type, outcome, COUNT(*) AS n FROM outcome GROUP BY case_type, outcome HAVING COUNT(*) >= 10 ORDER BY case_type, outcome
  ```
  - `K_MIN = 10` is a named constant.
  - Each row is validated through `StatsRow` (`n: Field(ge=10)`), so a regression fails closed (500) and never leaks a small group.
  - The query takes no parameters, so there is no injection surface, and it writes nothing.
- **`db.py`**: unchanged. The `outcome` table belongs to core.
- **`apps/api/tests/stats/{__init__,test_stats}.py`**:
  - **T-K10**: insert 9 rows of a new pair and 10 of another, then check that the 9 are absent and the 10 present.
  - The seeded `money_demand × closed_by_survivor` (7) is absent.
  - Every `n` is at least 10.
  - POST gives 405.
  - Responses contain only `caseType`, `outcome` and `n`.

## Hub tiles
None. `/demo` and `/dashboard` are not survivor screens, and a tile would surface the brand in `/app`.

## Tests
- **Vitest**:
  - `demo/lib/beats.test.ts`: every step route, after `:id` is filled in, matches a `ROUTES` path through react-router `matchPath`; there are 7 beats; and every scenario id is in `SCENARIOS`.
  - `dashboard/lib/stats.test.ts`: `totalsBy`.
  - The monitor carry-over test.
- **pytest**: T-K10 and the other tests above.
- **Playwright `e2e/p3-salwa.spec.ts`** (both projects):
  1. `/demo` → Load S1 → lands on `/app/home`. Then each beat step, going back to `/demo` with `page.goBack()` between them → URL matches the target, and beat 4 matches `/app/signals/<uuid>`.
  2. `/dashboard` shows the k-banner, contains no "closed by survivor" row under "money demand", and shows no number below 10.
  3. `assertOnlyLocalhost` and `assertNoHorizontalScroll`.

## Order of work
1. Carry-over (pilot email after the answer; monitor `validateEntry` and its test).
2. `beats.ts`, its test, `launch.ts`, then `DemoPage`.
3. The stats API and pytest.
4. The dashboard.
5. e2e and screenshots (390 and 1440 px, bn and en) in `docs/work/p3-salwa/img/`.
6. `progress.md`, `decisions.md`, then the reviews, `check`, `own`, the commits and the PR text in the scratchpad.

## Cut line (13:00)
Drop the 1–7 keyboard shortcuts and the second chart. The beat strip, the Load buttons, Reset, the k-banner and chart 1 stay.

## Risks
- **Some beat targets are other people's P3 routes** (`/app/ladder`, `/app/pack/print`). Until those merge, the target is a placeholder, but the URL still lands, so the tests still pass.
- **The 2-minute acceptance check is done by hand.** I time it and record the time in `progress.md`.
- **`loadScenario` fetches the bundled seed PNGs** from the same origin, so the network panel still shows localhost only.

## Verification
- `npm run check` on `p3/salwa`, covering ESLint, tsc, Vitest, pytest and the Playwright `p1`/`p2`/`p3-salwa` specs.
- `npm run own` must print `ownership OK for p3-salwa`.
- In the `npm run demo` offline build, a manual run of all 7 beats, timed. The network panel must show localhost only.
- Screenshots looked at one by one.
