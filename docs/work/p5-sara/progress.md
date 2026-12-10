# p5-sara: progress, Saturday 12 December 2026

Slice "Zero-image proof, real-phone pass". Prove and polish: no new feature, screen, route or string.

## The spec: `apps/web/e2e/zero-image.spec.ts` (mobile 390 px and desktop 1440 px)
Every tab is watched from its first request with `assertNoImageUpload` and `assertOnlyLocalhost`. That includes the
partner tab of each hand-over. Every request body of the context is also searched for the six demo pictures' own
bytes: raw, base64 and base64url (D-R9).

| Test | Steps | Asserted at the end |
|---|---|---|
| S1 Mitu | Intake by taps and the PIN; a real seal of `s1-screenshot.png` (real model); the ciphertext check on her own case; then the S1 seed: map (3 nodes), pack print (no `img`), hand-over to PCSW acknowledged in a second tab, then withdrawn | no image bytes, only localhost (both tabs); IndexedDB ciphertext only (twice) |
| S2 Shathi | The shared-phone plan; a threat sealed from `/app/seal?source=threat` with WhatsApp and `@demo_ex_partner`; the registry entry as Survivor-reported | no image bytes, only localhost; IndexedDB ciphertext only |
| S5 Joya | Beat 3 (3 links, related, a link by hand; 5 nodes); the plan with the s.40 step; the authorisation; hand-over to PCSW acknowledged, then withdrawn | no image bytes, only localhost (both tabs); IndexedDB ciphertext only |
| Server database | `schema_listing.py --json` (Python `sqlite3`, read-only) on `apps/api/deeptrace.db`: every table, every column; also counted inside each hand-over while its row exists | no BLOB or untyped column; no stored BLOB value; `referral_handover` present |

**The ciphertext check:** the raw IndexedDB `notes`, read with the browser's own API, holds only
`{id, caseId, iv, ct}` rows. Every `iv` is 12 bytes (the salt 16). No `ct` starts with a JPEG, PNG, GIF or WebP
header, and no `blobs` row decodes as an image. One picture decrypted with the PIN does decode (the control), and
none of its bytes is found in any stored `iv` or `ct`.

**Result:** 8 of 8 passed on the first run, both projects, and again after the review fixes (1.0 min). The checks
were also shown to fail:
- a planted plain PNG row fails the IndexedDB check twice (header and decode);
- the plain picture stored behind one byte fails it on the known plaintext;
- a small JSON POST with a demo picture in base64 fails the request check;
- a database with a BLOB column fails the server check.

Neither change was committed (decisions D-R4).

## Full suite (`npm run check:all`)
- `npm run check` → `check OK for p5-sara`; `npm run own` → `ownership OK for p5-sara`.
- `check:all` stops at its first step on Windows ("The command line is too long": all `src` files are passed to
  eslint, 8406 characters). It does the same on `main`; the script is frozen, so I opened #39.
- The same steps run by hand: `npx eslint src` exit 0, `npx tsc -b` exit 0, vitest 38 files and 316 tests passed,
  pytest all passed.
- Every e2e spec, both projects: 127 passed, 4 skipped, 1 failed. The failure was `p0-taeen` "every route renders"
  on desktop: a 5 s URL wait timed out under the full run's load. It passed twice when run alone.

## Jury screenshots (`img/`)
- `sqlite-schema.png` (+ `.txt`): the real output of `schema_listing.py`. 4 tables (audit, monitoring_watch,
  outcome, referral_handover), every column TEXT or INTEGER; BLOB or untyped columns: 0; BLOB values: 0.
- `network-seal.png`: **to do (Sara).** Steps:
  1. `npm run dev`, Chrome at http://localhost:5173/app.
  2. Open DevTools (F12) → Network, tick "Preserve log", and set the filter to All.
  3. In the console, run `__dt.loadScenario('s1-fake-page')`, then go to `/app/seal`.
  4. Pick `apps/web/src/core/demo/img/s1-screenshot.png` → Seal → "Get a time receipt".
  5. Click the `receipts` request → Payload: only `{"sha256": "…"}`. The Domain column shows only localhost.
  6. Screenshot the panel.
- `indexeddb-ciphertext.png`: **to do (Sara).** DevTools → Application → IndexedDB → `notes` → `blobs`. Click a row:
  `iv` and `ct` are bytes, with no picture. Screenshot it.

## Real-phone pass (Android over USB)
**To do (Sara)**, with these steps:
1. Install Android platform-tools.
2. On the phone, turn on USB debugging (Settings → About → tap Build number 7 times → Developer options).
3. `npm run demo`, then `adb reverse tcp:8000 tcp:8000`.
4. On the phone, open Chrome at `http://localhost:8000/demo`. Never a 192.168.x.x address.
5. Load S1, seal one fictional picture, time it cold and then warm, try QuickExit, and unlock with the PIN.

Results: (only the numbers and observations Sara gives)

## My screens through the new navigation (PR #36)
- Hub at 390 px: the seal, spread and hand-over tiles each open their screen.
- Sidebar at 1440 px: Seal evidence, Evidence, Where it has spread, and Send to someone who can help each open their
  screen.
- In Bangla: no console error, no horizontal scroll, and the same look as on `main`.

## Security review
`receipts`, `telegram`, `referral` and the core files they use: no finding at high confidence (decisions D-R8).

## Bugs
- **Fixed in my modules:** none needed. No `bug(seal|spread|partner)` issue is open.
- **Opened for others:** #37, `bug(core)`: in the laptop sidebar, the two-line labels in "Get help" crowd each other
  (rows are `min-h-10` with no padding).
- **Opened for others:** #38, `bug(core)`: the API test `test_no_blob_column_anywhere` passes an untyped column
  (SQLite gives it BLOB affinity).
- **Opened for others:** #39, `bug(core)`: `npm run check:all` fails on Windows at eslint (command line too long).
- **Morning walk:** `/demo`, 7 beats and 9 steps, at 390 and 1440 px. Every step landed, with no console error and
  no horizontal scroll.

## Hand-off note for Sunday's rehearsal
- `zero-image.spec.ts` is the live answer to "do pictures leave the phone?" Run it on the demo laptop once before the
  pitch (about 1 min).
- The cold seal was 5 to 9 s headless on Thursday: seal one picture before going on stage, so the model is warm. The
  phone time goes here once measured.
