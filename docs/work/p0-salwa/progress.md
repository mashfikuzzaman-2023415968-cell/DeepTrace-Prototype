# p0-salwa progress (Mon 7 Dec)

## Built (cut line, complete)
- **API core** (`apps/api`): `create_app()` and a module-level `app`; settings from the environment and `.env` (demo secret marked DEMO ONLY); a sqlite3 helper; **zero-image guard** (pure ASGI: 415 for any non-JSON body, 413 over 65,536 bytes counted while streaming, repeated content headers refused); **audit log** (time, method, route template, status only, FR-11.2); `pkgutil` discovery mounting `/api/<id>`; pydantic mirrors of spec 4.5 with `extra='forbid'`; `GET /api/health`; CORS for :5173; optional `apps/web/dist` serving with a traversal-safe SPA fallback.
- Placeholder packages `receipts referral telegram monitoring stats` (empty router, empty `db.init`), `conftest.py` (`app` and `client` fixtures on a temporary DB), `pytest.ini`, `.env.example`.
- `shared/demo-hashes.json`: the 5.3 recipe, flip lists checked by script (sizes 3, 5, 4, 6, 2, 12, 32, 34; copies disjoint).
- `core/demo`: six neutral PNGs (1.6 to 3.5 KB, no people, no text, made by `make_demo_pictures.py`); `scenarios.ts` with **the triage of all six** plus expected rules and steps, **full S1 and S5 seeds** and the S5 Telegram links; `seed.ts` `loadScenario` (caseStore and session only); `dev.ts` (`window.__dt` in dev or with `?demo=1`); `hashes.ts` (reads the lock file).
- `e2e/p0-salwa.spec.ts`: `gen hashes` (GEN_HASHES=1) and T-HASHLOCK.

## Checks (last run)
- pytest: `18 passed` (T-GUARD incl. duplicate Content-Type, T-AUDIT, health, discovery, SPA)
- vitest `src/core`: `14 passed | 6 skipped` (the 6 skipped are the seed run on the real store; they switch on when p0-sara merges)
- `tsc -b` OK, eslint OK on my files, `npm run own` → `ownership OK for p0-salwa`, `lint:spec` → `lint OK`
- Manual: `npm run dev:api` serves `{"ok":true,"version":"0.1.0"}`; a real `image/png` POST → 415; a chunked 70 KB JSON → 413.
- Playwright spec dry-run with a temporary stand-in `core/hash` (deleted afterwards, not committed): `gen hashes` wrote a lock, T-HASHLOCK passed. Without core/hash both tests skip with a reason.

## Security review
- One finding, fixed: duplicate `Content-Type` headers (image/png + application/json) passed the guard because the guard read the last value and Starlette reads the first. The guard now refuses repeated content headers, and a test proves the old guard failed and the new one passes.

## Left for late P0 (Tue 12:00, `git switch -C p0/salwa origin/main`)
- `app/core/outcomes.py`: the `outcome` table, 240 fictional rows, one group of 7.
- A small `app/core/demo_hashes.py` lock loader for the Python fixtures.
- Seed records of S2, S4 (`ext.threat.paid`), S6; S3's in-memory `under18` preselect (needs Raisa's `core/state/ui`).
- `shared/demo-hashes.lock.json`, from `GEN_HASHES=1 npx playwright test e2e/p0-salwa.spec.ts -g "gen hashes" --project=desktop` after Sara's `core/hash` is merged; then T-HASHLOCK goes green.
- Seed test on the real store: runs by itself once `core/store` exists; check its file names match my glob (`core/store/{index,caseStore,session}.ts`).

## Hand-off notes for Taeen (wiring)
- `main.tsx` must import `core/demo/dev.ts` once (e.g. add `'./core/demo/dev.ts'` to its eager glob), or `window.__dt` never appears and the e2e `loadScenario` helper waits forever.
- `playwright.config.ts`: the API can join `webServer` now (`npm run dev:api`, url `http://localhost:8000/api/health`).

## Known issues
- uvicorn's own console access log (from the frozen `dev:api` script) prints client IP and raw path to the terminal. Nothing is stored; the audit table is clean. If wanted, `--no-access-log` is a one-word contract patch to `package.json`.
- Until the lock file exists, seeded items have no `phash` (a console warning says so; values are never invented).

## Tue 8 Dec 2026: late P0 (branch `p0/salwa` from `origin/main` after `phase-0`)
- **`shared/demo-hashes.lock.json`**, made by `gen hashes` with the real `phash()` in Chromium:
  - `A_origin` is `fa6a856678c84357` and `B_origin` is `c16150be1f3f8743`.
  - **T-HASHLOCK now runs and passes** on both Playwright projects; it skipped before.
- **`app/core/outcomes.py`**:
  - The `outcome` table, created by `init_core` at start-up.
  - 240 fixed fictional rows, content-free (case type, outcome, a fictional institution code, ISO week). They are seeded once, so a restart adds nothing.
  - Exactly one group is under 10: `money_demand × closed_by_survivor`, which has 7.
- **`app/core/demo_hashes.py`**: `demo_hashes()` and `resolve_phash(key or hex)`, which read only the lock file.
- **Tests**: `tests/core/test_outcomes.py` checks the row count, the single group of 7, that a restart adds no rows, that the values are valid categories, that the lock distances equal the recipe, and key lookup. pytest: 23 passed.
- **Seeds**:
  - S2: two threat screenshots (`source: threat`), no registry.
  - S4: one threat screenshot and `ext.threat.paid = true`, written through `caseStore.setExt`.
  - S6: one link item; monitoring is left off.
  - S3: preselects `under18` through `core/state/ui` (in memory only); it still writes nothing.
  - Seed tests: 25 passed, including all six scenarios on the real encrypted store.
