# p0-salwa plan: Server and seed (Phase 0, Mon 7 Dec)

**Context.** This is my P0 slice on branch `p0/salwa` (from `scaffold`). It covers the FastAPI core with the zero-image guard (the server side of the "no pixels" promise and of O2/NFR-1), a content-free audit log (FR-11.2), auto-discovery for the five API modules, pydantic mirrors of spec 4.5, the demo hash recipe (5.3), and the demo seed (5.1) that every P1 test and the live demo load. On approval, this plan is copied to `docs/work/p0-salwa/plan.md`.

## Skills loaded
- `security-review`: run on the API before the PR.
- `code-review` (low): before the PR.
- `ponytail`: **not installed on this laptop** (not in the skills list). I follow its rule by hand: the smallest complete change. Noted here as spec 0.4 asks.
- No frontend skills: this slice has no screens.

## Files to create (all inside the p0-salwa paths)
**API (`apps/api/`)**
- `pytest.ini` (pythonpath `.`, `--import-mode=importlib`), `.env.example` (`DEEPTRACE_SECRET=demo-only-secret` marked demo only, `DEEPTRACE_DB`, `DEEPTRACE_SERVE_WEB=0`)
- `app/__init__.py`, `app/main.py`: `create_app()` plus a module-level `app = create_app()`. It adds CORS for `http://localhost:5173`, then the audit and guard middleware, a lifespan that creates the tables, `GET /api/health` returning `{ok: true, version}`, discovery, and, when `DEEPTRACE_SERVE_WEB=1`, `apps/web/dist` with an SPA fallback. The fallback is path-traversal safe, and `/api/*` never falls back to it.
- `app/core/settings.py`: a frozen dataclass read from the environment and `apps/api/.env` (python-dotenv). The default secret is `demo-only-secret` with a "DEMO ONLY" comment (it equals the Appendix E vector). The default DB is `apps/api/deeptrace.db` (git-ignored).
- `app/core/db.py`: `connect(path)` gives a stdlib sqlite3 connection with `Row` rows, one per request. `init_all(path)` creates the core `audit` table, then calls each module's `db.init(conn)`.
- `app/core/guard.py`: **pure ASGI**. For HTTP only:
  1. If the request declares a body (`Content-Length > 0` or `Transfer-Encoding`) and the media type is not `application/json` (parameters such as charset allowed), it returns **415** before reading anything.
  2. A `Content-Length` over 65,536 gets **413** at once.
  3. It reads the stream while counting bytes. Past 65,536 it returns **413** and the app never runs.
  4. Bytes that arrive with no declared body and no JSON type get **415** (defensive).
  5. It replays the buffered body to the app.

  Body-less GET and DELETE pass. Websocket and lifespan scopes pass through.
- `app/core/audit.py`: pure ASGI, outermost, `/api/*` only. It writes `{at (UTC ISO), method, path_template, status}`. The template comes from `scope["route"].path` (Starlette sets it), or `"unmatched"` (raw paths may hold tokens). No body, no query, no client IP, no headers.
- `app/core/discovery.py`: `pkgutil.iter_modules(app.modules.__path__)`, then imports `.router` and `.db` and mounts the router at `/api/<id>`.
- `app/core/contracts.py`: a `Strict` base with `extra='forbid'`, and mirrors of the 4.5 shapes. These are Health, ReceiptRequest/Receipt/ReceiptVerify/VerifyResult (sha256 pattern `^[0-9a-f]{64}$`), TelegramResolveRequest (the t.me regex), TelegramPost, TelegramRelatedRequest (min 1 item each), WatchRequest/WatchResponse, LinkWatchRequest (max 50)/LinkWatchResult, EvidenceContext, PackSummary, HandoverCreate (`expiresInHours: Literal[24,48,72]`), HandoverStatus/Ack/AckRequest, OutcomeRow, StatsRow. Enums use `Literal`, copied from `contracts.ts`. Module-specific logic (90-day limit, 404, 410, 409) stays in the owning P1 to P3 modules.
- `app/modules/__init__.py`, and for each of `receipts referral telegram monitoring stats`: `__init__.py`, `router.py` (empty `APIRouter`), `db.py` (empty `init(conn)`).
- `tests/conftest.py`: a `client` fixture that points `DEEPTRACE_DB` at a temporary path (monkeypatch) and runs `TestClient(create_app())` as a context so the lifespan runs.
- `tests/core/test_guard.py` (T-GUARD): `image/png`, `multipart/form-data` and `application/octet-stream` each get 415; a 65,537-byte JSON body gets 413; a GET and a body-less DELETE pass; a stray `image` field gets 422. That last case uses a test-only route added inside the test on a mirror model, so **no echo endpoint ships**.
- `tests/core/test_audit.py` (T-AUDIT): after `GET /api/health?x=secret`, the one row's columns are exactly `{id, at, method, path_template, status}` and no value contains `secret`. A templated route stores `/api/_t/{item_id}`, not the id.
- `tests/core/test_health.py`: the health endpoint, plus the SPA fallback when `SERVE_WEB=1` (using a temporary dist folder).

**Shared**
- `shared/demo-hashes.json`: the recipe of 5.3 exactly. `origins` maps each key to its picture path. `derived` maps each key to `{from, flip: [...], hamming}`. The flip lists are written out explicitly, including the 32-bit and 34-bit unrelated sets, and `usedBy` text is included. A one-off check confirms set sizes 3, 5, 4, 6, 2, 12, 32 and 34, and that the copies are disjoint.

**Web demo (`apps/web/src/core/demo/`)**
- `img/`: six lossless PNGs of 30 KB or less, flat-colour abstract or landscape illustrations with several shapes and gradients (no people, no text): `s1-screenshot.png`, `s5-screenshot.png`, `s2-threat-1.png`, `s2-threat-2.png`, `s4-threat.png` (abstract chat-bubble shapes), `s6-post.png`. They are generated by `docs/work/p0-salwa/make_demo_pictures.py` (Pillow, already installed). That script also runs a Python DCT pHash as a sanity check: 20 to 44 bits set, and origins more than 14 bits apart. The browser value stays authoritative.
- `scenarios.ts`: `SCENARIOS: Record<ScenarioId, Scenario>` holds, for all six: persona, `triage` (TriageAnswers or `null` for S3), in-memory `extras` (S3 `under18: 'yes'`), `opensAt`, `expectedRules` and `expectedSteps` (copied from the 5.1 table so P1 can assert literally), and `records` (S1 and S5 full tonight; S2, S4 and S6 records are late P0). Also `S5_TELEGRAM_LINKS` (the three beat-3 links) and the S5 Facebook link.
  - **S1:** a link item `facebook.com/fake.page.demo/posts/101`; the screenshot (blob = the S1 picture, pHash `A_origin`, nsfw `safe`, receipt); two group-post items (pHash `A_copy1` and `A_copy2`, no blob) so P4's live seal clusters with them; nodes for the page post and 2 group posts with matching-copy edges (Hamming 3 and 5); registry `@fake_profile_21` Observed; ladder with `platform_report` in progress.
  - **S5:** the screenshot (pHash `B_origin`); no map; ladder `pcsw_complaint` escalated with note `police_refused` (the ladder enum has no "refused", see decisions).
- `hashes.ts`: `demoHash(key)` reads `shared/demo-hashes.lock.json` through an optional Vite glob. Until the lock exists (late P0), pHash fields are left out and a dev warning is printed (fail visible, never invented).
- `seed.ts`: `loadScenario(id): Promise<string>` runs these steps:
  1. `caseStore.wipeAll()`.
  2. S3: return `/app/age` (no case, nothing written).
  3. `session.setPin('2468')`, then `unlock`.
  4. `createCase('bn')`, `updateCase({demo})`, `updateTriage`.
  5. Records through `addEvidence` (blob fetched from the bundled PNG), `updateEvidence({receipt})`, `upsertRegistry`, `upsertNodes`/`upsertEdges` (ids remapped), `setLadder`.
  6. Each manifest's `demo.contribute(caseId, id)`.
  7. `bus.emit('demo:loaded')`; return `opensAt`.

  The receipt `sig` = HMAC-SHA-256(`demo-only-secret`, `sha256|serverTime`) via Web Crypto, the same formula and secret as the API's demo default, so it really verifies. **Only `caseStore` and `session` are used, never Dexie.**
- `dev.ts`: installs `window.__dt.loadScenario` (load, then in-app navigate via pushState and popstate) only when `import.meta.env.DEV` or `?demo=1`.
- `seed.test.ts` (Vitest): a static check that `seed.ts` and `scenarios.ts` import no `dexie` and no `store/db`; scenario data checks (six ids, S3 has no triage, every triage matches its 5.1 row); a `describe.skipIf(no store)` that loads each scenario on fake-indexeddb (fetch stubbed): S3 leaves no case, S1 has 4 evidence, 1 registry entry, 3 nodes and 2 edges. It runs by itself once Sara's store is merged.

**E2E**: `apps/web/e2e/p0-salwa.spec.ts`
- `gen hashes` (only with `GEN_HASHES=1`): in the page, `import('/src/core/hash/index.ts')`, fetch each origin picture, `createImageBitmap`, `phash`. Then apply the flips in Node with BigInt and write `shared/demo-hashes.lock.json`.
- T-HASHLOCK (the default run): recompute both origins and compare them to the lock; every table distance is exact; origins more than 14 bits apart; unrelated hashes more than 14 bits from both origins; each origin has 20 to 44 bits set. Both tests skip, with a message, until `core/hash` and `playwright.config.ts` exist (Tuesday).

**Docs**: `docs/work/p0-salwa/{plan,concept,decisions,progress}.md`, `make_demo_pictures.py`.

## Contracts used
`contracts.ts` (Case, TriageAnswers, RouteExtras, EvidenceItem, HashReceipt, RegistryEntry, DistNode, DistEdge, LadderStep, ScenarioId, RuleId), spec 4.2 `caseStore`/`session` signatures, 4.3 `bus` and `ModuleManifest.demo`, 4.5 API shapes. The store, events and module are not on my branch yet (Sara's and Taeen's PRs), so `seed.ts` reaches them **with a lazy `import.meta.glob`**, typed with the exact 4.2 and 4.3 signatures. This is the same pattern Taeen uses in `core/shells/vault.ts`, and it keeps `tsc -b` green on my branch before the merges.

## Screens
None.

## Endpoints
`GET /api/health`, plus the guard and audit middleware on everything.

## Tests
T-GUARD, T-AUDIT, health and SPA (pytest), the seed test (Vitest), `gen hashes` and T-HASHLOCK (Playwright, run Tuesday).

## Risks
- **Wiring:** `main.tsx` is Taeen's frozen file. He has to import `core/demo/dev.ts` when he wires the spine (`import.meta.glob('./core/demo/dev.ts', {eager:true})`), or `window.__dt` never appears. I'll say this in the PR hand-off note.
- **Sara's real file names** may differ from `core/store/caseStore.ts`, `session.ts` and `core/hash/index.ts`. If so, I adjust the glob paths when her PR lands (a one-line change).
- **A degenerate browser pHash** for a picture: the Python sanity check lowers the risk, and T-HASHLOCK catches it on Tuesday (then I redraw).
- **`gh` is not installed** on this machine. You'll need to install it and log in (`! gh auth login`) before the PR step.

## Order of work
1. API core: settings, db, guard, audit, discovery, contracts, main, health.
2. Placeholders, conftest, pytest.ini, T-GUARD, T-AUDIT, then commit.
3. `demo-hashes.json` with its flip checker.
4. Pictures, then `scenarios.ts` (six triage records, S1 and S5 seeds), then `hashes.ts`, `seed.ts`, `dev.ts`, the seed test; then commit.
5. The e2e spec.
6. tsc, eslint, vitest, pytest, `npm run own`; `security-review`; `code-review low`; `progress.md`; push; PR.

## Cut line and late P0
- **Tonight (cut line):** the guard and audit core with tests, the six triage records, the S1 and S5 seeds, the recipe, the loader, and the e2e spec. Checkpoint at 23:00: if I'm behind, ship the guard, the triage records and S1, and move S5 to late P0.
- **Late P0 (Tue 12:00, `git switch -C p0/salwa origin/main`):** `app/core/outcomes.py` (the `outcome` table and 240 fictional rows with one group of 7), plus a small `app/core/demo_hashes.py` lock loader for the Python fixtures; the seed records of S2, S3 (the `under18` preselect through Raisa's ui state), S4 (`ext.threat.paid`) and S6; `shared/demo-hashes.lock.json` from `GEN_HASHES=1`; turning on the seed test against the real store.

## Verification
- `apps/api/.venv/bin/python -m pytest apps/api/tests` is green.
- `npm run dev:api`, then `curl localhost:8000/api/health` gives `{"ok":true,...}`. `curl -X POST -H 'Content-Type: image/png' --data-binary @x.png` gives 415.
- `cd apps/web && npx tsc -b && npx eslint src/core/demo e2e/p0-salwa.spec.ts && npx vitest run src/core/demo`.
- `npm run own` prints `ownership OK for p0-salwa`.
- After the merges: `window.__dt.loadScenario('s1-fake-page')` fills the store, and T-HASHLOCK passes.
