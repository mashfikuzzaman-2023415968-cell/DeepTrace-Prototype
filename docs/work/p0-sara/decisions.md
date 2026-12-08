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
- **D-V9 (8 Dec, late P0, by Sara):** `buildPackSummary` (`core/store/summary.ts`) builds every output object field by field from an allow-list, never by spreading a stored item, so `blobId`, ids, mime, bytes, receipt and signals cannot leave with a pack. Spec 4.2 gives only the signature, so two rules were chosen, each the reading that protects the survivor: (1) a registry entry is included only when its id was chosen **and** its `includeIn` holds the pack's variant (FR-14.4: the survivor decides which entries go into each pack); (2) `signalsIncluded` is true only when the caller asked **and** a chosen item carries a signal marked `includeInPack` (FR-4.4), so a summary never claims signals it does not carry. Taeen (pack, P3) may veto either in review.
