# p1-sara decisions

One line per deviation from spec 8.1 or the plan: what, why, who approved. "Plan" means `plan.md`, approved by Sara
in plan mode on Tuesday 8 December 2026.

- **D-S1 · Classifier: a pre-bundled file in `public/models/nsfw/`** (spec 8.1, briefing step 5.3 "record the
  choice"). The lockfile installs `@tensorflow/tfjs` in a layout Vite cannot bundle: `tfjs-core` is nested under
  `apps/web/node_modules` while `tfjs-layers` and the backends are hoisted to the root and cannot see it (472
  "Could not resolve" errors, dev and build). So `make_classifier_bundle.mjs` bundles the pinned nsfwjs 4.4.0 and
  tfjs 4.22.0 once with the esbuild already installed; MobileNetV2, WebGL backend. Measured: identical scores to
  the package's own bundle, every request same-origin, works from the production build, precached by the service
  worker. Approved: plan, decision 1 (option A). **For Taeen:** one line in `vite.config.ts`,
  `resolve: { dedupe: ['@tensorflow/tfjs-core'] }`, fixes the install for anyone who imports tfjs later; then this
  file could be replaced by a plain `import('nsfwjs/core')`.
- **D-S2 · Loaded with a module `<script>` tag, not `import()`.** Vite rewrites every `import(variable)` in source
  with `?import` and then refuses a file under `public/` ("should not be imported from source code"). A script tag
  is the supported way; the bundle registers itself as `globalThis.__deeptraceClassifier`. Found while building; no
  change to the plan's intent.
- **D-S3 · Final thresholds: unchanged.** `Porn + Hentai + Sexy` ≥ 0.25 is `explicit`, ≥ 0.10 `unsure`, else
  `safe`. On the 15 neutral pictures measured (6 demo + 9 fixtures) the highest sum was 0.0324, so no picture sits
  near a line; with no explicit test picture (fixtures are neutral by rule) there is no evidence to move them.
  `calibration.md` has the numbers.
- **D-S4 · Two time limits instead of one.** The classification has 8 s (spec 8.1); the first model load has its
  own 30 s. With one 8 s limit for both, a picture picked right after the screen opened was answered `unsure`
  while the model was still arriving (found by the e2e). Both still fail closed. Sara, plan risk 1.
- **D-S5 · A picture is stored on the phone only when the check said `safe`.** Otherwise the item keeps its
  fingerprints and details, not the picture, even encrypted. Approved: plan, decision 2.
- **D-S6 · `HAMMING_LIKELY` stays 10; no contract patch asked.** A crop to 80 % is 24 bits away and a screenshot of
  a screenshot 26, the same range as unrelated pictures (26 and more): a patch of at most 11 cannot reach them. The
  committed fixtures record this as a stated limit (`notRecognised`). Approved: plan, decision 3. Sara was told on
  Tuesday 8 December, before the Wednesday 09:00 limit.
- **D-S7 · Fixture families:** original, re-encode q60, a light crop (98 %), a heavier crop (90 %, "possibly the
  same") and the screenshot of a screenshot, plus four unrelated pictures. Spec 8.1 asked for "4 families"; the
  crop is kept at two strengths so both bands are shown. Approved: plan, decision 3.
- **D-S8 · `kind` is read, not asked:** `message` on the threat page, `screenshot` for a PNG, else `image`.
  Approved: plan, decision 4.
- **D-S9 · Receipts server stores nothing.** A receipt is checked by its HMAC signature, so `receipts/db.py` creates
  no table and the hash is written nowhere (tested). Approved: plan section 5.
- **D-S10 · `Loading` stands in for `Skeleton`.** `core/ui` gets `Skeleton` with `phase-0b`; until that merge the
  seal screen uses `components/Loading.tsx`. Swap after the merge. Plan risk 3.
- **D-S11 · Skills `frontend-design` and `ponytail` were not installed** in this session; their rules were applied
  by hand (spec 0.4: note it and continue). Plan decision 5.
