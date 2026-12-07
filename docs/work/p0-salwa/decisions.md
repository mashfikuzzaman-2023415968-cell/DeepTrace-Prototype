# p0-salwa decisions

- **D-S1:** `seed.ts` reaches `core/store` (p0-sara), `core/events.ts` and `core/module.ts` (p0-taeen) by lazy `import.meta.glob`, typed with the exact 4.2 and 4.3 signatures, so my branch builds before their PRs. With no store merged, `loadScenario` throws (fail closed) instead of half-loading. This is the same pattern as Taeen's `core/shells/vault.ts`. Approved with the plan.
- **D-S2:** `loadScenario(id, deps?)` takes optional dependencies so the seed test can run on a recording fake tonight. The app never passes them.
- **D-S3:** the S1 "2 group posts" are sealed as two evidence items (pHash `A_copy1` and `A_copy2`, context only, no picture) linked to their map nodes. Spec 5.3 needs the copies to cluster with a live seal of the S1 picture, and clustering works on the survivor's own sealed items (FR-5.1). Approved with the plan.
- **D-S4:** "S5 ladder step 3 refused" is `pcsw_complaint` with `status: 'escalated', note: 'police_refused'`, because `LadderStep.status` has no "refused" value. The triage also has `policeRefused: true` (R7). Approved with the plan.
- **D-S5:** the seeded S1 receipt is signed in the browser with the API's demo-default secret, using the same HMAC formula as `POST /receipts` (Appendix E), so it verifies on the demo server. It is marked DEMO ONLY in the code.
- **D-S6:** the API mirror models in `app/core/contracts.py` carry the shape checks of 4.5 (64-hex sha256, t.me regex, at most 50 urls, non-empty lists, enums). The checks that need state or the clock (90 days, 404, 409, 410) stay in the owning module.
- **D-S7:** the audit log stores `unmatched` as the path template for 404s and guard rejections, never the raw path (a raw path can carry a hand-over token). Only `/api/*` requests are audited, not static web files.
- **D-S8:** seed links use `https://` (for example `https://facebook.com/fake.page.demo/posts/101`). The spec writes them without the scheme. Same fictional links.
