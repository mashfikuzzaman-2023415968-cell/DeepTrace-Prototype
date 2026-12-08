# p0-sara walkthrough: the Phase 0 code I own, in plain lines

The Vault was built in Phase 0 by Salwa with the team's agreement (decisions D-V0). It is Sara's now, so every line
must be explainable to the jury. Read on 8 December 2026 together with `docs/work/p0-sara/{plan,decisions,progress}.md`.

1. **`apps/web/src/core/crypto/index.ts`: the locks.** Web Crypto only, no library, no server. A PIN becomes an
   AES-256 key through PBKDF2-SHA-256 with 210,000 rounds (slow on purpose, so guessing a PIN from a copied database
   costs time). `seal` and `open` encrypt with AES-GCM, each time with a fresh random 12-byte IV. `sha256Hex` is the
   exact fingerprint of a file.
2. **`apps/web/src/core/hash/index.ts`: the two ways to compare pictures.** `phash` draws a picture on a 32x32 canvas,
   turns it into brightness, applies a 2-D DCT, keeps the low-frequency 8x8 block and sets one bit for each value
   above the median: 16 hex characters that survive re-encoding. `phashFromLuma` is the pure part, testable without a
   canvas. `hamming(a, b)` counts the differing bits, 0 to 64.
3. **`apps/web/src/core/hash/constants.ts`: the two bands.** 0 to 10 bits apart is "likely the same image", 11 to 14
   is "possibly the same". Never shown as "same" and never as proof (FR-5.1).
4. **`apps/web/src/core/store/db.ts`: the on-device database.** IndexedDB named `notes` (neutral, like the tab title),
   through Dexie. All 14 tables were declared once in P0, so no module needs a schema change. Every row is
   `{id, caseId, iv, ct}`; only `id` and `caseId` are indexed.
5. **`apps/web/src/core/store/session.ts`: the PIN session.** The key exists only in memory: locking, QuickExit, two
   idle minutes or a reload drops it, and then nothing can be decrypted. A wrong PIN returns false and shows nothing;
   after five misses every try fails for 30 seconds. `LockedError` is thrown by every store call while locked.
6. **`apps/web/src/core/store/custody.ts`: the chain of custody (FR-3.6).** Each entry's hash covers the previous
   entry's hash, so changing, removing or reordering any entry breaks the chain. `verifyChain` names the first entry
   that does not match. It supports, never replaces, the s.65B(4) certificate.
7. **`apps/web/src/core/store/caseStore.ts`: the only door to case data.** It encrypts every value before it touches
   IndexedDB and is scoped to the active case: no function can read or overwrite another case's rows (FR-14.5).
   `addEvidence` seals the picture encrypted and appends the custody entry `sealed`. `wipeAll` is the one call allowed
   while locked, because delete-all must work from any state.
8. **`apps/web/src/core/store/summary.ts`: what a partner may ever receive (late P0, 8 December).** `buildPackSummary`
   builds the pack summary field by field from an allow-list: case code, situations, fired rules, the chosen
   fingerprints with their context, the chosen registry labels. No blob, no `blobId`, no PIN (D-V9).
9. **`apps/web/src/core/store/index.ts`: the public door.** Modules import `caseStore`, `session`, `LockedError` and
   `buildPackSummary` from here, never from `db.ts`.
10. **`apps/web/src/core/api.ts`: the only way to the server.** JSON only, 64 KB at most, 8-second timeout. It throws
    *before sending* a Blob, File, ArrayBuffer or FormData at any depth, a `data:image/` string, or an oversized
    body. A network problem is normal on a phone, so it returns `{ok: false}` instead of throwing into the UI.

The one-sentence version for the jury: *the phone keeps the picture encrypted under the PIN, the server only ever
sees fingerprints, and a hash-chained log shows who did what, when.*
