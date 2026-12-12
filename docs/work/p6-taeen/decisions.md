# p6-taeen decisions (one line each)

- D-13: the optional gender question is removed from `/app/situation`; `survivorGender` stays in the type (additive-only) but is always `prefer_not`; R13 fires for every adult case.
- R17 (identity exposure): "support first, no police" (`/app/services`) is offered before the threat path, in the legal plan and the threat plan.
- `EDIT_COSINE` = 0.61: lowest planted variant cosine 0.7572 (family B `crop_70`), highest decoy or other-family cosine 0.4656; 0.61 sits in the middle of the gap.
- Collection decoys are the other demo pictures (S2, S4, S6) plus two home photos (Dhaka lake at dusk, Dhaka skyline at night); all fictional or non-identifying.
- The Python pHash port matches Chrome's canvas exactly (point-sampled bilinear at pixel centres, white background, rounded luma), verified at distance 0 against the lock file for S1 and S5.
- The API audit log stores the route template without the router prefix (`/image`), so the no-store test matches `LIKE '%/image'`.
- The slice also owns `apps/web/src/modules/partner/**` (identity chip; the hand-over applies the pack's redactions) and `apps/web/src/modules/dashboard/i18n/**` (case-type label); spec Appendix B updated.
- Emergency window Continue: back where the person was when opened from the header button or the assistant (router state `back`), else on to `/app/age` (the intake flow).
- Redaction suggestions: every pattern runs on the person's own words (story, captions, notes); evidence links, account names and registry handles get only phone and email, because the abusive post or account is the evidence. A profile-shaped link (one path part) in the person's own words is suggested as their own profile.
- Redactions are hidden values in `case.ext.pack`; the pack print and the hand-over summary both replace them with `▇▇▇` and carry only counts. Picture previews are never in a pack, so they always count as hidden.
- Deletion policy: only the deadline date is kept, in plain `localStorage` (`dt.expire`), so the check runs on the unlock screen before any PIN and the data goes even if nobody unlocks again. A garbled value counts as "never" (deleting on a broken date would be worse). `wipeAll` clears it.
- Home: the six-step and A-F section sits right after the belief band and is first in the nav.
- `/demo` Selected workflow: step 1 loads S1 fresh; steps 2-6 keep the open case (`keep`), so an "Add to my case" shows on the source graph.
- WhyPanel for discover, assist and prevent: the law box is hidden when a screen has no law entry (assist gives no legal advice).
- Take It Down link `https://takeitdown.ncmec.org` (NCMEC's own site) added to the legal directory and the prevent screen; the proposal cites the service [19] but lists only the stopncii.org address. Raisa to verify with the other directory entries.
- Export (application step 6): the pack can include the observed source graph (posts numbered P1… by observed time, each with platform, label, link and time; relationships "P1 → P3: edited copy"; the earliest observed marked) and the person's notes on each item. Both are off until ticked. The hand-over always carries the graph (the consent screen lists it). One builder, `core/store/summary.ts` `sourceGraph`, for both, redacted, with no internal ids.
- `PackSummary.graph` (CP-14) holds `posts` and `links` as well as counts; links use `source`/`target` because `from` is a Python keyword.
