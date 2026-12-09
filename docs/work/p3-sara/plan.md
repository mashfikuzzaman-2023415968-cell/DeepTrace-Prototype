# p3-sara "Hand-over and partner inbox": Phase 3 plan


## Context
Phase 3, Thursday 10 December. Slice `p3-sara` covers module `partner` and API `referral` (FR-8.2, 8.3, 8.4, 10.1;
proposal 10.2, 10.5, 10.6). A survivor sends their case **summary** (never pixels, never the PIN) to a fictional
partner, with explicit consent and a link that expires. They see the acknowledgement (first name or role only,
Simulated) and can withdraw. The partner works in a dark inbox.

Checked tonight:
- Phases 0 to 2 are merged; my PR #21 is in; tag `phase-2`; branch `p3/sara` exists; setup OK.
- The referral pydantic models already exist in frozen `app/core/contracts.py`: HandoverCreate, HandoverCreated,
  AckRequest, Ack, HandoverStatus, OutcomeRow, PackSummary. The core `outcome` table exists (`core/outcomes.py`).
- `caseStore` has `addHandover`, `listHandovers` and `updateHandover`, but **no delete**.
- The legal module's `api` has no "next step" function.
- `getModuleApi('registry').validateEntry` exists.

Skills: `deeptrace-ui` was read in full. `frontend-design` and `ponytail` are not installed, so I apply their rules by
hand, as in P1 and P2. `security-review` runs before the PR.

## Decisions you should know
1. **Withdraw, locally.** Core has no `deleteHandover`. Withdraw sends `DELETE` to the server, which really deletes
   the row, and the phone records the id in `case.ext.partner.withdrawn`, so the hand-over shows as "Withdrawn".
   No contract patch is needed.
2. **What is sent.** `buildPackSummary({variant, evidenceIds: all, registryIds: all, includeSignals: false})`.
   - The variant is `lawyer` for NLASO and `pcsw` for the others.
   - Registry lines go in only when the survivor put that account in that pack (`includeIn`, their own choice in
     `/app/registry`).
   - Signals are never sent here.
   - The consent screen lists the summary's contents in plain words.
3. **The link.** It opens the hand-over until it expires or is withdrawn: the partner comes back to record an
   outcome. "One-time" means one hand-over per link, with its own random token, not a second view.
   - `id` and `token` are both `secrets.token_urlsafe(24)`.
   - The inbox lists the token so the prototype's partner can open it. There is no partner login in the prototype;
     the pilot needs one (proposal 14.4, partner verification). This goes in decisions.md.
4. **Statuses:** `waiting`, `acknowledged`, `not_usable`; past expiry → 410.
   - Expired rows are kept and answered 410 (a pilot would purge them on a schedule); the inbox shows them as
     "Expired".
   - Withdrawn rows are deleted, so they answer 404.
5. **Simulate no reply** (demo button): says "No reply from <recipient> yet" and offers the next best route. That is a
   link to `/app/plan` (legal exposes no next-step function), plus "Send to someone else", which keeps the first
   hand-over. The survivor decides.
6. **Outcome row** (content-free, FR-10.2).
   - `caseType` is picked by the partner from the summary's situations.
   - `outcome` is one of the 5.
   - `institution` is the fictional code for the recipient, matching `core/outcomes.py`: pcsw→`demo-police-desk`,
     nlaso→`demo-legal-aid`, university_committee→`demo-university`, ngo→`demo-ngo`.
   - `week` is the ISO week of today. The server checks the institution set and the `YYYY-Www` shape (422).
7. **Under 18.** If `useUi.under18` is set, `/app/handover` goes to `/app/child` and nothing is sent (the child path
   stores nothing). The hook is a copy inside `partner`, because cross-module imports are not allowed.

## Files (all inside my paths)
- **API** `apps/api/app/modules/referral/`:
  - `db.py`: table `referral_handover` with id, token (unique), case_code, recipient, summary (JSON text),
    created_at, expires_at, status, ack_at, ack_by, ack_note, reason.
  - `router.py`: the 7 routes of spec 4.5, plus `POST /partner/handovers/{id}/not-usable {reason}` (cut line). Its
    small request model, with a reason enum and `extra='forbid'`, is local to the module.
  - `__init__.py`.
- **API tests** `apps/api/tests/referral/test_referral.py`.
- **Web** `apps/web/src/modules/partner/`:
  - `lib/handover.ts` (survivor side): `RECIPIENTS`, `variantFor`, `send`, `status`, `withdraw`, `readExt`,
    `summaryFacts` (counts for the plain-words list).
  - `lib/partner.ts` (partner side): `inbox`, `byToken`, `acknowledge`, `notUsable`, `recordOutcome`, `isoWeek`,
    `institutionFor`.
  - `lib/useChildStop.ts`.
  - `components/SummaryFacts.tsx`: "They will receive" and "They will NOT receive", shared by both sides. The
    partner side uses dark variants.
  - `pages/HandoverPage.tsx`, `pages/PartnerPage.tsx`, `pages/PartnerHTokenPage.tsx`.
  - `i18n/en.json` and `i18n/bn.json`; `module.ts` (hub tile order 40, `Send`).
  - `lib/handover.test.ts` (T-HANDOVER) and `lib/partner.test.ts`.
- **e2e** `apps/web/e2e/p3-sara.spec.ts`. **Docs** `docs/work/p3-sara/{plan,decisions,progress}.md` and `img/`.
- **Carry-over**:
  - `modules/spread/lib/spread.ts` and `lib/reports.ts` call `validateEntry` before every `upsertRegistry`; an invalid
    entry is skipped silently, with no log.
  - Test: a stored entry with an unknown key is not saved by "Mark as submitted".

## Core and contracts used
- `buildPackSummary` (`core/store/summary.ts`).
- `caseStore`: `addHandover`, `updateHandover`, `listHandovers`, `getActiveCase`, `getExt`, `setExt`.
- `api.get`, `api.post`, `api.del` (`core/api.ts`).
- `getModuleApi('registry')`.
- `useUi` (lang, toast, under18).
- `core/ui`: PageHeader, Card, ChoiceChips, Toggle, Button, BottomActionBar, StatusBadge, SimulatedBadge,
  EvidenceLabel, Dialog, Field, TextInput, TextArea, EmptyState, Skeleton, LanguageToggle, num, date, time.

## Screens (390 and 1440 px; `/app` is the 720 px column, the partner shell is dark)
1. **`/app/handover` (consent).**
   - PageHeader "Send to someone who can help".
   - Recipient chips: PCSW, NLASO, University committee, NGO, each with a one-line description and "fictional in
     this demo". None is selected; Skip is offered.
   - Two cards:
     - "They will receive": case code, situations, N fingerprints with seal times, N links and where seen, N accounts
       with their labels, which rules apply.
     - "They will NOT receive": your pictures, your PIN, your notes on this phone that are not in the pack, your
       name, your location.
   - Expiry chips 24 / 48 / 72 h, none selected.
   - A consent Toggle, **off**: "I agree to send this summary to <recipient>".
   - BottomActionBar: **Send** (enabled only when recipient, expiry and consent are set) and **Not now**.
   - After Send, a hand-over card:
     - recipient, "Expires <date time>", the one-time link (monospace, wraps) with Copy, status "Waiting for partner";
     - an ack card when acknowledged (SimulatedBadge, "<first name or role> acknowledged", the note, the time);
     - buttons "Simulate no reply" (with the demo badge) and **Withdraw**. Withdraw opens a Dialog that says the server
       copy is deleted and that what the partner already read cannot be recalled.
   - Earlier hand-overs are listed under "Your hand-overs".
2. **`/partner` (inbox, dark).**
   - A heading, LanguageToggle, and a list of cards: case code, recipient, received, expires, status badge, and
     "Open" (44 px).
   - EmptyState "No hand-overs yet".
   - At 1440: two columns of cards.
3. **`/partner/h/:token`.**
   - The summary laid out for a caseworker: case code, situations, a fingerprint table (hash prefix, sealed time,
     link, platform) that turns into cards on the phone, accounts with EvidenceLabel, the rules. The line "No images
     are ever sent. Hashes show a file's integrity, not who made it" (Q-A7).
   - Actions:
     - **Acknowledge**: a field "Your first name or role" (40 characters at most) and a note → the ack state.
     - **Pack not usable**: reason chips (missing information, hard to read, wrong office, other) → 410 / 409 rules.
     - **Record outcome**: case type and outcome chips → "Recorded (anonymous count)".
   - The 410 and 404 states are plain sentences.

## Strings (bn / en, identical keys; all Bangla is a draft for review)
- `hub.title`: অন্যের সাহায্য নিন / Send to someone who can help · `hub.body`: আপনার সম্মতিতে, ছবি ছাড়া একটি সারাংশ পাঠান / Send a summary, with your consent and without pictures
- `handover.title`: যিনি সাহায্য করতে পারেন তাঁকে পাঠান / Send to someone who can help · `handover.intro`: কে কী পাবেন, পাঠানোর আগে দেখে নিন। সিদ্ধান্ত আপনার। / See who receives what before anything is sent. You decide.
- `recipient.{pcsw,nlaso,university_committee,ngo}` + `recipientBody.*`: পিসিএসডব্লিউ / PCSW · জাতীয় আইনগত সহায়তা সংস্থা / NLASO · বিশ্ববিদ্যালয় কমিটি / University committee · এনজিও / NGO; `fictional`: এই ডেমোতে কাল্পনিক / Fictional in this demo
- `receive.title`: তাঁরা পাবেন / They will receive · `receive.{code,situations,fingerprints,links,accounts,rules}` with `{{n}}`
- `notReceive.title`: তাঁরা পাবেন না / They will NOT receive · `notReceive.{pictures,pin,name,location}`: আপনার ছবি / your pictures · আপনার পিন / your PIN · আপনার নাম / your name · আপনার অবস্থান / your location
- `expiry.title`: লিংকটি কতক্ষণ খোলা থাকবে? / How long may the link open? · `expiry.h`: {{n}} ঘণ্টা / {{n}} hours
- `consent`: আমি এই সারাংশটি {{recipient}}-কে পাঠাতে রাজি / I agree to send this summary to {{recipient}}
- `send`, `sending`, `sent`, `link`, `copy`, `copied`, `copyFailed`, `expires`, `waiting`: অংশীদারের উত্তরের অপেক্ষায় / Waiting for partner
- `ack.title`: {{by}} পেয়েছেন বলে জানিয়েছেন / {{by}} has acknowledged · `ack.at`
- `noReply.button`: উত্তর না আসার অবস্থা দেখুন (ডেমো) / Simulate no reply (demo) · `noReply.body`: {{recipient}} এখনো উত্তর দেননি। পরের ভালো পথ: / {{recipient}} has not replied yet. The next best route: · `noReply.plan` / `noReply.other`
- `withdraw.button`, `withdraw.title`, `withdraw.body`: সার্ভারের কপি মুছে যাবে। অংশীদার যা আগে দেখেছেন তা ফেরানো যায় না। / The server copy is deleted. What the partner has already seen cannot be recalled. · `withdraw.done` · `status.{waiting,acknowledged,not_usable,expired,withdrawn}`
- `error.{offline,locked,failed}`, `history.title`
- Partner: `inbox.{title,intro,empty,emptyBody,open,received,expires,code}`, `view.{title,noImages,fingerprints,links,accounts,rules,situations,expired,gone}`, `ack.{field,hint,note,submit,done}`, `notUsable.{button,title,reason.{missing,unreadable,wrong_office,other},submit,done}`, `outcome.{title,caseType,outcome,submit,done}` + `outcomeValue.{removed,complaint_registered,referred,closed_by_survivor,no_response}`, `situation.*`
- Carry-over adds no strings.

## Endpoints (spec 4.5; module checks live in the router)
| Route | Success | Rejects |
|---|---|---|
| POST /referral/handovers | 201 `{id, token, expiresAt}` | bad enum or extra field (`image`) → 422 (core model); body has `data:` → 422 |
| GET /referral/handovers/{id} | `{status, ack?}` | 404; 410 past expiry |
| DELETE /referral/handovers/{id} | 204, row gone | 404 |
| GET /referral/partner/inbox | list without summary bodies: id, token, caseCode, recipient, createdAt, expiresAt, status | |
| GET /referral/partner/handovers/by-token/{token} | one hand-over with summary | 404; 410 |
| POST /referral/partner/handovers/{id}/ack | `{ack}` with simulated true | 404; 410; second ack → 409; `by` over 40 or note over 500 → 422 |
| POST /referral/partner/handovers/{id}/not-usable | `{status}` | 404; 410; already answered → 409 |
| POST /referral/outcomes | 201 | bad enum → 422; unknown institution or week shape → 422 |

## Tests
- **pytest (T-HANDOVER):**
  - create → inbox → by-token → ack → status shows the ack;
  - a second ack → 409; past expiry (row's expires_at set back in the test) → 410 on status, by-token and ack;
  - withdraw → status 404, by-token 404, and the row is absent from the table;
  - bad recipient or hours → 422; an `image` field → 422; a `data:image` string → 422; a body that is not JSON → 415
    (core guard);
  - outcome 201 adds one row to `outcome`; a bad outcome → 422;
  - the summary is stored as text with no blob field; the tokens are random and distinct.
- **Vitest (T-HANDOVER), `api` stubbed, real store:**
  - Send writes exactly one hand-over whose summary equals `buildPackSummary` (the same keys) and posts
    `{caseCode, recipient, summary, expiresInHours}` only.
  - Withdraw calls DELETE and marks it withdrawn.
  - An ack is saved with `updateHandover`.
  - Under 18 → nothing is sent.
  - `isoWeek` and `institutionFor`.
- **Carry-over Vitest:** an entry with an unknown key is not saved.
- **Playwright `p3-sara.spec.ts`, both viewports:**
  - load S1 → `/app/handover` → PCSW, 72 h, consent → Send → read the link;
  - open `/partner/h/<token>` in a **second tab** → Acknowledge → the first tab shows the ack (polling), within 30 s;
  - `assertNoImageUpload` and `assertOnlyLocalhost` on both tabs; no `img` with a blob or data source on the partner
    page; no horizontal scroll.

## Risks
- Port 5173 held by another project again: I'd use the scratch config on 5177, as in P2.
- Polling: a 4 s interval, also run when the tab regains focus (`visibilitychange`), stopped on ack, expiry or 404.
- The dark shell with core Cards: Cards stay light (bg-surface) on the night page, so text contrast is unchanged.
- Two tabs share IndexedDB, but the partner pages read nothing from it (they use only the API).

## Order
1. Carry-over `validateEntry` + test → commit `P3: spread: validate registry entries before saving`.
2. API `referral` + pytest → commit.
3. Web lib + Vitest → commit.
4. `/app/handover` → partner pages → hub tile → commit.
5. e2e (both viewports) → commit.
6. **13:00 checkpoint.**
7. Screenshots in `img/` (390 and 1440, bn and en); decisions.md, progress.md; `/code-review low`, `/simplify`,
   `/security-review`; `npm run check` and `npm run own`; PR "P3 sara: Hand-over and partner inbox" by 16:30. Then
   stop.

## Cut line (13:00)
"Pack not usable" (route, button, strings), and the 24 and 48 h options (72 h only).

## Verification
- `npm run check` → `check OK for p3-sara`; `npm run own` → `ownership OK for p3-sara`.
- By hand on the dev server: S1 → hand over → the second tab acknowledges → the first tab shows it in under 30 s; the
  partner page has no picture.
