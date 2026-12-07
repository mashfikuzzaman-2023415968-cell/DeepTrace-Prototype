# p0-sara decisions

- **D-V0 (7 Dec):** Sara could not build P0; the team agreed that Salwa builds slice p0-sara on branch `p0/sara`. Commits are authored by Salwa.
- **D-V1:** `caseStore.wipeAll()` is the one call allowed while locked. Delete-all must work from any state, it reveals nothing, and the demo seed calls it first on a freshly loaded (locked) page. Every other call throws `LockedError`. Approved with the plan.
- **D-V2:** `session.setPin()` refuses when a PIN already exists. Changing a PIN would mean re-encrypting every row, which is not in scope. Approved with the plan.
- **D-V3:** custody rows encrypt `{seq, entry}`, so the chain order is reliable without a readable order or time column in IndexedDB.
- **D-V4:** `kv.salt` stores its bytes unencrypted in the `iv` field, because it is needed before any key exists (a salt is not secret). `check` and `activeCaseId` are encrypted.
- **D-V5:** pHash uses the unnormalised DCT-II (spec 4.2 names no normalisation). The same input always gives the same bits; T-HASHLOCK locks the demo values. Transparent areas are drawn on white.
- **D-V6:** `api.ts` also refuses a JSON body containing `data:image/` (an image as text is still an image). Approved with the plan.
- **D-V7:** plan, ladder, check-ins and monitoring are one row per case (`id = caseId`). Every write refuses an id that belongs to another case (added after the security review).
- **D-V8:** the store emits the 4.3 events through `core/events.ts`, reached by an eager glob until p0-taeen is merged (a no-op before that).
