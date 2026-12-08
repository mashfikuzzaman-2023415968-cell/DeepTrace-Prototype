# p1-sara progress: Sealing (Phase 1, Tuesday 8 December 2026)

## Built
- **`/app/seal` (S5).** Pick a picture or screenshot (`accept="image/*"`) or add a link only. The check runs on the
  phone with a placeholder while the model loads the first time. The picture is blurred behind a content warning
  unless the check says `safe`; a safe picture is small, with a Hide toggle and "the check can be wrong". Optional
  details: link, platform chips (with Skip), account, first seen, caption. **Seal** computes SHA-256 and pHash on
  the phone, stores through `caseStore.addEvidence` (custody `sealed`, event `evidence:sealed`), plays the seal
  moment ("Sealed · 12:41 · fingerprint 3f9a1c2b…"), then offers "Get a time receipt (sends only the fingerprint)".
  `?source=threat` gives the heading "Seal the threatening messages" and `source: 'threat'`.
- **`/app/evidence`.** Newest first; a thumbnail only for `safe` items behind a Show/Hide toggle; "Sealed" badge
  and a "Time receipt" tick.
- **`/app/evidence/:id`.** SHA-256 and pHash with Copy buttons; the details; the custody timeline with "Chain
  intact" from the hash chain; the receipt (server time, signature); "Run signal check" to `/app/signals/:id`.
- **Classifier, fail-closed.** nsfwjs 4.4.0 MobileNetV2, pre-bundled into `public/models/nsfw/` (D-S1, D-S2),
  never from the internet. `Porn + Hentai + Sexy` ≥ 0.25 `explicit`, ≥ 0.10 `unsure`, else `safe`; an error, an
  untrusted answer, an 8 s check or a 30 s first load answer `unsure` (D-S3, D-S4). A picture is stored only when
  `safe` (D-S5).
- **Fixtures** (`modules/seal/fixtures/`): one landscape in five versions and four unrelated pictures, neutral,
  nobody in them, with `pairs.json`. Calibration in `calibration.md`: re-encode 0, light crop 2, crop 90 % 12,
  screenshot of a screenshot 26 (a stated limit), unrelated 26 to 42. `HAMMING_LIKELY` stays 10 (D-S6).
- **API `receipts`.** `POST /api/receipts` `{sha256}` → `{sha256, serverTime, sig}`; `POST /api/receipts/verify`
  → `{valid}`. Stateless, constant-time, extra fields refused (D-S9).
- **Hub tile** "Seal evidence" (order 10). 84 strings in bn and en.

## Tests
- Vitest (50 in the module): T-FAILCLOSED (`classify.test.ts` 16, `seal.test.ts` 15, `model.test.ts` 2),
  T-PHASH (`pairs.test.ts` 17); core T-I18N passes for the module.
- pytest `apps/api/tests/receipts`: 17 (happy path, the documented HMAC, verify, tampered hash/time/signature,
  another secret, bad hex 422, extra field 422, image body 415, the hash is stored nowhere).
- Playwright `e2e/p1-sara.spec.ts`, both projects: 10 passed, 2 skipped (the `gen pairs` writer). A fixture
  sealed through the real file chooser with the real model; sealing sends nothing; the receipt is exactly one
  `POST /api/receipts` whose whole body is `{sha256}`; 3 custody entries and "Chain intact"; **T-NOUPLOAD** with
  `assertNoImageUpload` and `assertOnlyLocalhost`; a corrupt file seals nothing; the threat heading; list and
  detail without horizontal scroll; the live half of T-PHASH.
- Also checked by hand: the classifier works from the production build (`vite build`) and the service worker
  precaches all four model files; axe (WCAG 2.1 A and AA) finds no violation on any screen in either language.

## Acceptance (spec 8.1), in bn and en
- [x] Seal a fixture at 390 and 1440 px; sealed chip visible; custody log with 2 or more entries.
- [x] Images blurred unless `safe`, with a content warning; corrupt file → "We could not read this file. Try a
      screenshot instead.", nothing sealed, nothing sent.
- [x] Nothing but a fingerprint ever reaches the server (T-NOUPLOAD and the request-body assertion).
- [x] Timing: a 1.83 MB screenshot from pick to "Seal" ready in 0.62 to 0.78 s on the laptop with the model warm.
      **Open:** the mid-range phone measurement is for the Phase 5 real-phone pass.

## Cut line
Nothing was cut: both crop families, the screenshot of a screenshot and `/verify` are in.

## Known issues
- `core/ui` has no `Skeleton` until `phase-0b`; `components/Loading.tsx` stands in (D-S10). Swap after the merge.
- The detail page and the receipt idempotency read the whole evidence list, because `caseStore` has no
  `getEvidence(id)`; fine for a case's handful of items.
- `readBytes` in `lib/seal.ts` copies the private one in `core/store/caseStore.ts`.
- Headless software rendering makes the first model load slow (6 to 11 s in tests); the e2e waits are sized for it.
- Bangla strings are drafts for native-speaker review (proposal 8.3).

## Screenshots (`img/`, 26 files)
`evidence-list`, `seal-pick`, `seal-ready`, `seal-sealed`, `seal-receipt`, `evidence-detail` at 390 and 1440 px,
and `evidence-detail-history` at 390 px, each in `bn` and `en`.

## Hand-off for Phase 2
- **p2-sara (spread):** `fixtures/pairs.json` and `fixtures/pairs.ts` (`inBand`, `UNRELATED_ABOVE`) are ready for
  T-CLUSTER. "Likely the same image" does not catch heavy crops or screenshots of a post; say so on the map.
- **p2-taeen (signals):** `/app/evidence/:id` links to `/app/signals/:id`; an item's `nsfw`, `mime`, `width`,
  `height` and `bytes` are stored; the picture itself is stored only for `safe` items.
- **p2-raisa (threat):** link to `/app/seal?source=threat`; items sealed there are `kind: 'message'`.
- **Taeen:** `resolve: { dedupe: ['@tensorflow/tfjs-core'] }` in `vite.config.ts` would make tfjs importable for
  everyone (D-S1).
