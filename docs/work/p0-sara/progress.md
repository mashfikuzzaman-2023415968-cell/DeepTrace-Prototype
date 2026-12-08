# p0-sara progress (Mon 7 Dec; built by Salwa)

## Built (cut line, complete)
- `core/crypto`: `sha256Hex`, PBKDF2-SHA-256 210,000 iterations → non-extractable AES-GCM-256 key, `seal`/`open` with a fresh 12-byte IV per row.
- `core/hash`: `phash` exactly as in spec 4.2 (canvas part plus a pure `phashFromLuma`), `hamming`, `constants.ts` (`HAMMING_LIKELY = 10`, `HAMMING_POSSIBLE = 14`), `sha256Hex` re-exported.
- `core/store`:
  - `db.ts`: Dexie `notes`, all 14 tables, `{id, caseId, iv, ct}` rows, only `id` and `caseId` indexed.
  - `session.ts`: PIN of 4 to 8 digits; a wrong PIN returns false; 5 misses give a 30 s wait; idle lock after 2 minutes; `LockedError`.
  - `custody.ts`: the hash chain.
  - `caseStore.ts`: every 4.2 function, all encrypted and scoped to the active case.
  - `index.ts`.
- `core/api.ts`: JSON only. It throws on Blob, File, ArrayBuffer, typed arrays, FormData (at any depth), `data:image/` text, and bodies over 64 KB. 8 s timeout; `{ok:false}` on network trouble.

## Checks (last run)
- Vitest `src/core`: **43 passed**: T-CRYPTO; T-CUSTODY with the Appendix E vector (`edd2200c…`, `8a12a6d7…`, `brokenAt: c1` for every changed field); SHA-256("abc"); 14 tables; the store smoke test; wrong PIN; 5-miss wait; idle lock; `wipeAll` leaves no `notes` database; monitoring off by default and never touching evidence; no cross-case read or write; api refuses Blob and the rest.
- `tsc -b` OK, eslint OK, `npm run own` → `ownership OK for p0-sara`.
- **Integration (scratch worktree, deleted afterwards):** `p0/sara` + `p0/salwa` + `p0/taeen` merged with **no conflicts**. All 64 core tests pass, including the demo seed of all six scenarios on this real encrypted store and Taeen's T-ROUTES. With the real `phash`, `gen hashes` and **T-HASHLOCK pass on both Playwright projects**.
- Security review: no exploitable finding. Cross-case write protection was added after it (D-V7).

## Late P0 (Tue 8 Dec, by Sara; `git switch -C p0/sara origin/main`)
- `core/store/summary.ts`: `buildPackSummary` (spec 4.2), what a partner may ever receive, built field by field from an allow-list so `blobId`, ids, mime, bytes, receipt and signals cannot leave with a pack (D-V9). Exported from `core/store/index.ts`.
- `core/store/summary.test.ts`, 6 tests on the S1 seed through the real encrypted store: the exact summary; no `blobId` and no `data:` string although the sealed picture has a blob (a deliberate spread of the stored item makes 3 tests fail); caller order, repeated and unknown ids; nothing from another case; the `includeIn` rule per pack (FR-14.4); the signals rule (FR-4.4); `LockedError` while locked; `no active case`.
- Checks: `npm run check` -> `check OK for p0-sara` (ESLint, tsc, Vitest 101 passed in 10 files); `npm run own` -> `ownership OK for p0-sara`; `code-review low`: no finding.

## Known issues and notes
- PBKDF2 makes a single `unlock` take about 0.1 to 0.3 s on a laptop, and longer on a cheap phone. This is the intended cost of guessing; check it in the P5 real-phone pass.
- The 5-miss counter is in memory (spec: "client side"), so a reload resets it. A 4 to 8 digit PIN can be brute-forced offline from a copied database; spec line 838 states this limit.
- Optional hardening, not needed now: bind each row to its table and id with AES-GCM associated data.
