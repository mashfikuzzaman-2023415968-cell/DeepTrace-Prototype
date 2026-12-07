# p0-sara plan: Vault (Phase 0, Mon 7 Dec; built by Salwa, who took over the slice with the team's agreement)

**Context.** The Vault is the phone side of "seal it": SHA-256 and pHash on the device, an encrypted IndexedDB store behind a PIN, a hash-chained custody log, and an API client that cannot send pixels (FR-3.4, FR-3.6, NFR-1, NFR-2). Every P1 module codes against these exact 4.2 names. Taeen's shells already import `core/store/session.ts` (`session.hasPin/lock/isUnlocked`, polled every second). My `p0/salwa` seed and T-HASHLOCK import `core/store/{caseStore,session}.ts` and `core/hash/index.ts` (`phash`). Branch `p0/sara` from `scaffold`; the user pushes it. On approval this plan is copied to `docs/work/p0-sara/plan.md`.

## Skills loaded
`security-review` (crypto and API client, before the PR), `code-review` (low). `ponytail` is not installed on this laptop, so I follow its smallest-change rule by hand. No screens, so no UI skills.

## Files to create (all inside the p0-sara paths)
- **`core/crypto/index.ts`**:
  - `sha256Hex(data: BufferSource | string)`, lowercase hex.
  - `newSalt()` (16 random bytes).
  - `deriveKey(pin, salt)`: PBKDF2-SHA-256, **210,000** iterations, AES-GCM-256, non-extractable.
  - `seal(key, bytes) -> {iv, ct}` with a **fresh 12-byte IV** per call; `open(key, iv, ct)` throws on a wrong key (the GCM tag fails).
  - `sealJson` / `openJson` wrappers.
- **`core/hash/index.ts`**:
  - `phash(img: CanvasImageSource) -> string`, exactly as in 4.2: draw to a 32x32 canvas, luma = 0.299R + 0.587G + 0.114B. It delegates to a pure `phashFromLuma(luma)` (2-D DCT-II, top-left 8x8, median of the 63 non-DC values, bit = above median, row-major, first bit most significant, 16 lowercase hex), so it is testable without a canvas.
  - `hamming(a, b)` (0 to 64; throws on a value that is not 16-hex).
  - Re-exports `sha256Hex` and the constants.
- **`core/hash/constants.ts`**: `HAMMING_LIKELY = 10`, `HAMMING_POSSIBLE = 14`.
- **`core/store/db.ts`**:
  - Dexie database `notes` with **all 14 tables** (`cases, evidence, blobs, custody, registry, plans, ladder, checkins, handovers, monitoring, alerts, nodes, edges, kv`). Each schema is `'id, caseId'`; rows are `{id, caseId, iv, ct}`.
  - `kv` holds `salt` (plain: it is needed before there is a key), and `check` and `activeCaseId` (both encrypted).
- **`core/store/session.ts`**: `session` with these functions:
  - `hasPin()`.
  - `setPin(pin)`: 4 to 8 digits; refuses when a PIN already exists, because re-keying is not in scope. It stores the salt and an encrypted known token, and leaves the session unlocked.
  - `unlock(pin)`: returns `false` on a wrong PIN and reveals nothing. After 5 misses, every try returns `false` for 30 s.
  - `lock()`, `isUnlocked()`.
  - `startIdleTimer(ms = 120_000)`: pointer, key, touch and scroll events reset it, and when it fires it calls `lock()`.
  - Also `LockedError` and an internal `key()` accessor for the store. The key lives only in memory.
- **`core/store/custody.ts`**:
  - `entryHash(prev, e)` = sha256hex(prevHash + '|' + [id, caseId, evidenceId ?? '', at, action, detail].join('|')).
  - `ZERO_HASH`.
  - `verifyChain(entries) -> {ok, brokenAt?}`: pure, so the Appendix E vector is tested directly.
- **`core/store/caseStore.ts`**: every function of 4.2, with the exact signatures.
  - Every call throws `LockedError` while locked, except `wipeAll`. Delete-all must work from any state, and my seed calls it first.
  - Rows are encrypted JSON.
  - Custody rows store `{seq, entry}` inside the ciphertext, so the order is reliable without a plaintext column.
  - `addEvidence` stores the blob encrypted (`blobs` table) and appends custody `sealed`.
  - Plan, ladder, check-ins and monitoring are one row per case (`id = caseId`).
  - `listRegistry` and the other list functions read the active case only; no cross-case function exists.
  - `setMonitoring` writes only the `monitoring` table.
  - `getMonitoring` returns the `enabled:false` defaults when no row exists.
  - `wipeAll` runs `db.delete({disableAutoOpen:false})`, clears local and session storage, and locks.
  - Events (`case:created`, `triage:updated`, `evidence:sealed`, `evidence:updated`, `registry:changed`, `plan:updated`, `ladder:updated`, `monitoring:changed`, `store:wiped`) go out through `core/events.ts`, reached by eager glob because it is Taeen's file and not merged yet. They are a no-op until then.
- **`core/store/index.ts`**: re-exports `caseStore`, `session` and `LockedError`.
- **`core/api.ts`**: `api.get/post/del(path, body?)` returns `{ok:true, status, data} | {ok:false, status?, error:'network'|'timeout'|'http'}`.
  - It **throws** (a programmer error, never sent) on a Blob, File, ArrayBuffer, typed array or FormData body, checked anywhere inside the object. It also throws on a serialised body over 65,536 bytes or one containing `data:image/`.
  - 8 s `AbortController` timeout. The JSON content type is set only when there is a body. A network failure returns `{ok:false}` instead of throwing.
- **Tests**:
  - `core/crypto/crypto.test.ts` (T-CRYPTO): SHA-256 of "abc" = `ba7816bf...15ad`; a round trip; the ciphertext is not the plaintext; two seals of the same value use different IVs; a wrong PIN key fails.
  - `core/hash/hash.test.ts`: `phashFromLuma` gives 16 hex; identical input gives Hamming 0; `hamming` values; an inverted pattern gives a large distance.
  - `core/store/custody.test.ts` (T-CUSTODY): the Appendix E entries give `edd2200c...` and `8a12a6d7...`; changing any field of entry 1 gives `brokenAt: 'c1'`.
  - `core/store/store.test.ts`: the store smoke test (create a case, add evidence with a Blob, lock, a read throws `LockedError`, unlock, read the blob back, `verifyCustody` is ok); a wrong PIN gives `false` and the store stays locked; 5 misses give a 30 s wait (fake timers); `wipeAll` leaves no `notes` database, no storage and a locked session; monitoring is off by default and setting it leaves evidence untouched; no cross-case registry.
  - `core/api.test.ts`: refuses a Blob, File, ArrayBuffer, FormData and a nested Blob; refuses over 64 KB; network failure gives `{ok:false,error:'network'}`; timeout gives `{ok:false,error:'timeout'}`; a 204 is OK.
- **Docs**: `docs/work/p0-sara/{concept,plan,decisions,progress}.md`.

## Contracts used
`contracts.ts` (Case, TriageAnswers, EvidenceItem, CustodyEntry, CustodyAction, RegistryEntry, Plan, LadderStep, CheckIn, Handover, MonitoringSettings, MonitoringAlert, DistNode, DistEdge, ModuleId, Lang, Hex); spec 4.2 signatures; Appendix E vectors; 4.3 events (by glob).

## Screens / endpoints
None. The client calls the API built by p0-salwa.

## Risks
- **jsdom quirks**: `Blob.arrayBuffer` is missing (I hit this in the seed test). Blob bytes are therefore read through `FileReader` when `arrayBuffer` is absent.
- **PBKDF2 at 210k** is about 0.1 to 0.3 s per derivation; the tests keep derivations few.
- **Canvas pHash in the browser** cannot run in jsdom. It is covered by p0-salwa's T-HASHLOCK (dry-run proven) and by p1-sara's T-PHASH.
- **The `wipeAll`-while-locked exception** and the **`setPin` refusal when a PIN exists** are recorded in `decisions.md`.

## Order of work
1. crypto with its test.
2. hash with its test.
3. db, session, custody with the vector test.
4. caseStore with the smoke tests.
5. api with its test.
6. tsc, eslint, vitest, `npm run own`; `security-review`; `code-review low`; `progress.md`. The user pushes and the PR follows.

## Cut line and late P0
- **Tonight (cut line):** crypto, hash, store, session, custody, api, with all their tests.
- **Late P0 (Tue 12:00, `git switch -C p0/sara origin/main`):** `core/store/summary.ts` `buildPackSummary` (output with no `blobId` and no `data:` string, tested).

## Verification
- `cd apps/web && npx vitest run src/core/crypto src/core/hash src/core/store src/core/api.test.ts && npx tsc -b && npx eslint src/core/crypto src/core/hash src/core/store src/core/api.ts`
- `npm run own` prints `ownership OK for p0-sara`.
- Cross-check: with `p0/salwa` merged locally in a scratch worktree, the seed test's real-store block (6 tests) passes and T-HASHLOCK runs against the real `phash`.
