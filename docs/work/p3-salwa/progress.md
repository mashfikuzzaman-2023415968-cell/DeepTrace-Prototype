# p3-salwa progress: Presenter launcher and institution dashboard (Thu 10 Dec 2026)

## Done
- **Carry-over: monitor approve.**
  - `approve` checks the entry with the registry module's `validateEntry` before it writes anything.
  - If the registry refuses it: none of the five R16 items is written, the alert stays pending, and the review page says "Could not add it now. Nothing was saved."
  - Any other failure gets a neutral message.
  - Test: the refusal case of T-MON-APPROVE.
- **Carry-over: pilot email.** Kept as a placeholder (Salwa's decision).
- **Carry-over: CP-5 font fix.** Not merged into main yet, so in English mode "বাংলা" still shows as boxes. That is Taeen's fix.
- **`/demo`** (public shell, `noindex` from `index.html`):
  - **Beat strip:** the 7 beats of spec 10.3, each with its point and what to show. One button per step: S2 `/app`, S2 `/app/threat`, S5 `/app/spread/link`, S1 `/app/signals/:id`, S1 then S5 `/app/plan`, S1 `/app/pack/print`, S1 `/app/ladder` then `/app/monitor`.
  - **Keys 1 to 7** start a beat. They are ignored in inputs and dialogs.
  - **Six scenario cards**, with persona and age from `SCENARIOS`, a story and what to show. Each has **Load**, which runs `loadScenario` and then opens the scenario's `opensAt` route.
  - **Reset demo:** a Dialog, then `caseStore.wipeAll`. The demo PIN 2468 is shown on the page.
  - **Presenter checklist:** offline build, ribbon, network panel (localhost only), zoom, backup video.
- **`/dashboard`** (PartnerShell):
  - "Mock data" and Simulated badges, and the k-banner "Groups under 10 are hidden to protect privacy (k at least 10)".
  - Three `countUp` numbers that respect reduced motion.
  - Two CSS bar charts, by case type and by outcome, with a text label and count on every bar.
  - A table of the visible groups.
  - Loading and error states, with Retry.
- **API `GET /api/stats/anonymised`:** a read-only `GROUP BY case_type, outcome HAVING COUNT(*) >= 10` query. The response goes through `StatsRow` (`n >= 10`), so it fails closed. The seeded group of 7 (money_demand × closed_by_survivor) never appears.

## Tests
- **pytest `tests/stats`** (4 tests):
  - T-K10: a group of 9 is absent, a group of 10 present.
  - The seeded group of 7 is absent, and every other seeded group is shown exactly.
  - Every row holds only type, outcome and n ≥ 10.
  - POST and DELETE get 405.
- **Vitest:**
  - `demo/lib/beats.test.ts` (4 tests): every beat step and every `opensAt` matches a route in `core/routes.ts`.
  - `dashboard/lib/stats.test.ts`: `totalsBy`.
  - Monitor: the refusal test (10 tests in total).
- **Playwright `e2e/p3-salwa.spec.ts`** (2 tests × 2 viewports):
  - `/demo`: Load S1 lands on `/app/home`. Then each of the 9 beat steps lands on its route; beat 4 opens `/app/signals/<uuid>`, and 7b opens monitor unlocked.
  - `/dashboard`: the k-banner is shown, there is no group under 10, and no horizontal scroll.
  - Both tests check `assertOnlyLocalhost`.
- **`npm run check`:** "check OK for p3-salwa": ownership, ESLint, tsc -b, Vitest, pytest, and Playwright 18/18 (p1, p2 and p3 specs, both viewports).
- **`npm run own`:** "ownership OK for p3-salwa".
- **Offline `npm run demo`:** all 9 steps clicked through from `/demo` at 1440 px.
  - `window.__dt` is absent.
  - 0 requests outside localhost.
  - The launcher's own overhead is 2.2 s for all 9 steps. The rest of the 2 minutes is the presenter talking, and the only thing typed is the PIN, after a reload before 7b.
- **Reviews:**
  - `code-review low`: 3 fixes (an honest error toast, the dashboard retry, keys behind the dialog). One false positive: `validateEntry` does not check `evidenceIds`.
  - `simplify`: 5 small fixes (a stable `go`, a typed draft, `K_MIN` in the test, `OutcomeRow` reused, one dialog guard).
  - `security-review`: no high-confidence findings.

## Screenshots (`img/`, each one looked at)
demo-en-390, demo-en-1440, demo-bn-390, demo-bn-1440, dashboard-en-390, dashboard-en-1440, dashboard-bn-390, dashboard-bn-1440.

## Not done / hand-off
- The 2-minute run with the real P3 screens (`/app/ladder`, `/app/pack/print`) needs those PRs merged. Today they land on placeholders, but the URLs are already right.
- Bangla strings are drafts for Raisa's read-through, especially the beat points and the dashboard outcome labels.
- **Monday sprint 10.5 (b)**, a dashboard statistic: add a field to `StatsRow` through Taeen, or derive it in `lib/stats.ts` from the visible groups only.
