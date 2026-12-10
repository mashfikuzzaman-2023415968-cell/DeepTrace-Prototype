# p5-sara "Zero-image proof, real-phone pass": Phase 5 plan

## Context
Phase 5 (Saturday 12 December) is prove and polish: no new features. My slice proves the central promise of the
proposal (14.1, "original images never leave this box"):
- No request carries image bytes or leaves localhost, across S1, S2 and S5.
- The phone stores only ciphertext.
- The server has no image column.

I also run the real-phone pass (spec 3.1) and `/security-review` on my three APIs, and fix or file what the sweeps
find.

Checked this morning:
- `main` is at `phase-4` plus PR #36; `p5/sara` was created from `origin/main`; setup OK.
- The `/demo` walk covered 7 beats and 9 steps, at 390 and 1440 px. Every step landed, with no console error and no
  horizontal scroll. My screens look right from the new sidebar.
- The only open issue is #35, `bug(core)`, for Taeen. No `bug(seal|spread|partner)` issue is open.
- The dev DB has 4 tables (audit, monitoring_watch, outcome, referral_handover), all TEXT or INTEGER.
- IndexedDB `notes` has 14 tables of `{id, caseId, iv, ct}` (`core/store/db.ts:3-15`). Pictures are in `blobs`, and
  `caseStore.getBlob` decrypts them (`caseStore.ts:169`).

## Skills
- `deeptrace-ui` was read; it applies to any screen I fix.
- `ponytail` is not installed, so I apply its rules by hand, as before.
- `security-review` runs on `receipts`, `telegram` and `referral`.

## 1. `apps/web/e2e/zero-image.spec.ts` (both projects)
I follow `scenario-s1.spec.ts` (store helper L13-17, seal steps L64-75) and `scenario-s5.spec.ts` (warm-up, beat
3, hand-over). A local `watch(page)` combines `assertNoImageUpload` and `assertOnlyLocalhost`, as `scenario-s5`
does. It is attached right after `newPage`, before the first `goto`, on every tab. There is no `waitForTimeout`.

**Test S1, Mitu:** a real intake, a real seal, then the seeded case.
- `/app` → Open → no danger → not under 18 → PIN 2468 twice → two situations and three wishes. These are the
  steps of `scenario-s1` part 1.
- `/app/seal` → pick `core/demo/img/s1-screenshot.png` → Seal → sealed chip.
- Load S1, then `/app/spread/map` (3 nodes), then `/app/pack/print` (no `img` in main).
- `/app/handover`: PCSW, 72 h, consent, Send. The partner tab acknowledges, and the first tab shows the ack.
  Withdraw → 204.
- Then the ciphertext check (below), and `watch()` asserts.

**Test S2, Shathi:**
- Load S2 → `/app/threat/prevent` → `/app/seal?source=threat` → pick `s2-threat-1.png`, WhatsApp, `@demo_ex_partner`
  → Seal.
- `/app/threat` → add to the registry as Survivor-reported.
- Ciphertext check, then the asserts.
- The QuickExit step of `scenario-s2` is left out. It leaves for google.com by design, so it cannot sit under
  `assertOnlyLocalhost`; `scenario-s2` already covers it. This goes in decisions.md.

**Test S5, Joya:**
- Map warm-up → load S5 → three links, related posts, the Facebook link → map with 5 nodes and 4 edges.
- `/app/plan` → `/app/authorisation`.
- Hand-over to PCSW, acknowledged in a partner tab, then withdrawn.
- Ciphertext check, then the asserts.

**Ciphertext check (`assertCiphertextOnly(page)`, local helper):** I open the raw IndexedDB `notes` with the
browser's `indexedDB` API, not the app's code, and read every store. It asserts:
- every row's keys ⊆ {id, caseId, iv, ct};
- no string value anywhere contains `data:image` or `blob:`;
- every `ct` is an ArrayBuffer whose first bytes are not the magic of JPEG (FF D8 FF), PNG (89 50 4E 47), GIF
  (47 49 46 38) or WebP (RIFF…WEBP);
- `createImageBitmap(new Blob([ct]))` rejects for every `blobs` row;
- `blobs` has at least one row.

**Control:** `caseStore.getBlob(id)` for one sealed picture does decode with `createImageBitmap`, so the check above
looks at real pictures that are encrypted. I don't scan for magic bytes in the middle of the data: random ciphertext
can contain them by chance.

**Test "server has no image column" (no page needed):** it runs Python's `sqlite3` through
`node ../../scripts/py.mjs -c …`, using `execFileSync` from `node:child_process`. The path is `apps/api/deeptrace.db`
(core settings default), with `DEEPTRACE_DB` honoured if set. It lists every table with `PRAGMA table_info`, and
asserts:
- no declared type contains `BLOB`, and none is empty (an untyped column has BLOB affinity);
- `SELECT count(*) … WHERE typeof(col) = 'blob'` is 0 for every column;
- `referral_handover` exists.

The table and column list is also printed to the report.

## 2. Jury screenshots → `docs/work/p5-sara/img/`
- **You take, I guide:**
  - `network-seal.png`: Chrome DevTools Network panel during a seal. Only localhost; the one POST `/api/receipts`
    with body `{sha256}`.
  - `indexeddb-ciphertext.png`: Application → IndexedDB → notes → blobs, showing `iv` and `ct` as bytes.
- **I make:** `sqlite-schema.png`. It renders the real output of the schema listing (the same command as the test)
  to a PNG with Playwright, plus a `.txt` copy.

## 3. Real-phone pass (you do it, I guide; Android + USB)
1. You install Android platform-tools (adb) yourself and enable USB debugging on the phone.
2. `npm run demo` (serves on :8000), then `adb reverse tcp:8000 tcp:8000`, then Chrome on the phone at
   `http://localhost:8000/app`. Never a 192.168.x.x address.
3. Load S1 (from `/demo`), seal one fictional image (the fixture picture), time it cold and warm, then try QuickExit
   and the PIN.
4. You tell me the times and what you saw. I write exactly that in `progress.md` and never fill in a number you did
   not give. If it is not done: "not done: <reason>".

## 4. Bugs (my modules)
| # | What | Mark |
|---|---|---|
| — | No `bug(seal\|spread\|partner)` issue is open now. Issues the sweeps file today: `must` first, one commit each, `P5: <module>: <fix> (#n)`, each answered with its commit. | as tagged |
| F1 | Core sidebar: the two-line labels "Send to someone who can help" and "Someone is threatening me" sit almost touching. → issue `bug(core): laptop sidebar, two-line labels crowd each other, expected the same gap as one-line items` for Taeen. | should (theirs) |
| F2 | If my spec finds a failure in another module → an issue plus `test.fixme('#n')` on that step. | — |

The cold seal (5 to 9 s headless) is measured on the phone, not optimised. If it is over 5 s there, it goes in the
hand-off: seal once before going on stage.

## 5. Security review
`/security-review` on `apps/api/app/modules/{receipts,telegram,referral}`, plus anything it flags in core. A real
problem in my modules is fixed; a core finding becomes `bug(core): …`.

## Files I will touch
- `apps/web/e2e/zero-image.spec.ts` (new)
- `docs/work/p5-sara/{plan,decisions,progress}.md` and `img/`
- Any `seal`, `spread`, `partner`, `receipts`, `telegram` or `referral` file that an issue points to

## Risks
- **Load flakes:** run with nothing else running (Taeen's note: stop the other Docker project). A spec that times
  out once and then passes alone is reported with both results.
- **Cold Vite cache after `npm ci`:** the spec warms the map and seal modules first, as `scenario-s5` does.
- **A real seal takes up to 60 s headless:** `test.setTimeout(180_000)` per scenario.
- **Hand-overs left in the dev DB:** every hand-over is withdrawn.
- **`check:all` is long:** run it once before each push, not in a loop.

## Order and merge rounds
- **By 12:30 (PR, 13:00 merge):**
  1. `zero-image.spec.ts`, green on both viewports → commit.
  2. `sqlite-schema.png`.
  3. Issue F1.
  4. `/security-review` and fixes.
  5. decisions.md and progress.md (first version).
  6. `/code-review low`, `/simplify`, `npm run check`, `npm run own`, `npm run check:all`.
  7. PR "P5 sara: Zero-image proof, real-phone pass".
- **Afternoon (by 17:30, 18:00 merge):**
  1. `git merge origin/main`.
  2. Fix the issues filed against my modules.
  3. Your two DevTools screenshots and the real-phone numbers go into `img/` and `progress.md`.
  4. Rerun the checks, then push.
- **After 18:00:** stop.

## Verification
- `npx playwright test e2e/zero-image.spec.ts` is green on mobile and desktop, twice.
- `npm run check` → `check OK for p5-sara`; `npm run own` → `ownership OK for p5-sara`.
- `npm run check:all`: every spec that passes on `main` still passes. A failure is checked on a clean `main` before
  anything is blamed.
