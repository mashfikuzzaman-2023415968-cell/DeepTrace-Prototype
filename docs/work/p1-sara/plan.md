# p1-sara plan: Sealing (Phase 1, Tue 8 Dec)

**Slice.** `p1-sara` on branch `p1/sara` (from tag `phase-0`): module `seal`, API `receipts`. FR-3.1, 3.2, 3.3, 3.5.
Authority: spec 8.1. Written 8 December 2026, 02:00 to 03:00, before any code. **No code before this is approved.**

## 0. Six decisions I need from you

1. **How the classifier is loaded.** The frozen lockfile installs TensorFlow.js in a layout Vite cannot bundle (472
   "Could not resolve @tensorflow/tfjs-core" errors in dev, and the build fails; measured with the app's own config).
   `import { load } from 'nsfwjs/core'` therefore cannot ship as the briefing assumed. Two ways out:
   - **A. Pre-bundled file in my own path (what I will build unless you say otherwise).** One script bundles the
     pinned packages once, with the esbuild already in `node_modules`, into `apps/web/public/models/nsfw/`
     (1.1 MB library + lazy chunks of 104 KB and 3.4 MB). The page loads it lazily from our own server. Measured:
     WebGL backend, no console errors, every request same-origin, 3.6 s first load and 0.3 to 0.5 s per image in
     headless Chromium. No frozen file changes, nobody has to wait for anybody.
   - **B. Wait for a contract patch.** One line in frozen `apps/web/vite.config.ts`:
     `resolve: { dedupe: ['@tensorflow/tfjs-core'] }`. Verified: dev and build then work. Cleaner (no 4.6 MB of
     generated files in git), but Taeen has to merge it before I can build. If A ships, the patch becomes optional
     tidying for a later phase. **Please tell Taeen either way: the installed tfjs is unusable by Vite today.**
2. **A picture is kept on the phone only when the check says `safe`.** For `explicit` or `unsure` the app stores the
   fingerprints and the context, never the picture (the preview you see right after picking it lives in memory only).
   This is the image-free promise taken seriously: the app never holds a picture it could not confirm, not even
   encrypted. On the seal screen the picture is still **shown blurred, with a content warning**, as the brief says.
3. **Fixtures, given the measurement** (`calibration.md`): re-encoding gives Hamming 0, a light crop 2, but a real
   crop is 24 and a screenshot of a screenshot is 26, the same range as unrelated pictures. So: keep
   `HAMMING_LIKELY = 10`, ask for no patch (the brief's limit of 11 cannot reach 24), and ship the fixtures that tell
   the truth: original, re-encode at quality 60, a light crop, a heavier crop (12, "possibly the same"), the
   screenshot of a screenshot recorded as *not recognised*, and four unrelated pictures.
4. **The item's `kind`** is not asked, it is read: `message` from the threat page, else `screenshot` for a PNG and
   `image` for anything else. One less question on a hard screen.
5. **Skills.** `deeptrace-ui` is loaded. `frontend-design` and `ponytail` are not installed in this session (they are
   not in `/skills`), so I follow their rules by hand: craft through `core/ui`, smallest complete change. Spec 0.4
   says to note it and continue.
6. **Order.** Step 4 started before Step 3's pull request because that commit needs the git identity that comes from
   your gh login. Step 3 is built, tested and checked; it is committed and its PR opened as soon as gh is logged in.

## 1. Skills loaded

| Skill | Status |
|---|---|
| `deeptrace-ui` | loaded first; wins every design choice |
| `frontend-design` | not installed; craft rules applied by hand (one primary action, restraint, the seal moment) |
| `ponytail` (full) | not installed; smallest complete change, a test only for logic that could embarrass us live |
| `code-review` (low), `simplify`, `security-review` | available; run before the PR |

## 2. Files (all inside the `p1-sara` paths of ownership.yaml)

**Web, `apps/web/src/modules/seal/`**
- `module.ts` (edit): add `hubTiles`; routes and i18n stay exactly as they are.
- `i18n/en.json`, `i18n/bn.json` (edit): every string of section 7.
- `pages/SealPage.tsx`, `pages/EvidencePage.tsx`, `pages/EvidenceIdPage.tsx`: replace the placeholders, keep the default exports.
- `lib/classify.ts`: the thresholds, the label rule, and the fail-closed check (error or 8 s timeout is `unsure`).
- `lib/model.ts`: the lazy loader (`Promise<NsfwModel>`), the only place that knows where the model comes from.
- `lib/seal.ts`: read a file, fingerprint it, check it, store it through `caseStore` with its custody entries; the receipt.
- `components/Picture.tsx`: blurred unless `safe`, content warning, Show / Hide toggle.
- `components/SealMoment.tsx`: the lock, the fingerprint path and the chip (`sealLock`).
- `components/ContextFields.tsx`: link, platform chips, account, first seen, caption (each optional, Skip on the chips).
- `components/Fingerprint.tsx`: a value in monospace with a Copy button.
- `components/CustodyLog.tsx`: the timeline and "Chain intact".
- `components/Loading.tsx`: the placeholder while the model loads the first time. `core/ui` has no `Skeleton` until
  `phase-0b`; this local one is replaced by the core `Skeleton` right after that merge.
- `fixtures/`: the pictures and `pairs.json` of section 8.

**Model, `apps/web/public/models/nsfw/`:** `classifier.js` and `chunks/` (generated, see decision 1).

**API, `apps/api/app/modules/receipts/`:** `router.py` (the two routes), `db.py` (no table: a receipt is checked by its
signature, so the server stores no hash), `__init__.py` (docstring).
**API tests, `apps/api/tests/receipts/`:** an empty `__init__.py`, `test_receipts.py`.

**e2e:** `apps/web/e2e/p1-sara.spec.ts`.
**Docs, `docs/work/p1-sara/`:** `concept.md`, `p0-walkthrough.md`, `plan.md`, `decisions.md`, `calibration.md`,
`progress.md`, `img/`, `make_fixtures.py` (generates the pictures with Pillow from the API venv),
`make_classifier_bundle.mjs` (generates the model files).

Nothing else is touched: no file under `core/**`, no config, no lockfile, no other module, no new dependency
(the `buffer` polyfill that nsfwjs needs is already installed as its peer dependency).

## 3. Contracts and core functions used

- `contracts.ts`: `EvidenceItem`, `EvidenceContext`, `HashReceipt`, `CustodyEntry`, `CustodyAction`, `Platform`.
- `caseStore`: `addEvidence` (appends custody `sealed` and emits `evidence:sealed` itself, so I do not emit it twice),
  `updateEvidence` (receipt), `listEvidence`, `getBlob` (local only), `appendCustody`, `listCustody`,
  `verifyCustody`, `getActiveCase`. `LockedError` and `session` for the locked state.
- `core/crypto`: `sha256Hex`. `core/hash`: `phash`, `hamming`, `HAMMING_LIKELY`, `HAMMING_POSSIBLE` (tests).
- `core/api.ts`: `api.post('/receipts', { sha256 })`. The only call to the server in the slice.
- `core/ui`: `PageHeader`, `Button`, `Card`, `ChoiceChips`, `Field`, `TextInput`, `BottomActionBar`, `StatusBadge`,
  `cx`, `num`, `date`, `time`; `useUi().toast` and `lang`.
- `core/theme/motion.ts`: `useMotion()`: `sealLock`, `stagger`, `press`.
- i18n: `useTranslation(['seal', 'core'])`; shared words from `core`: `status.sealed`, `skip`, `notNow`, `back`, `close`.
- Server: `app/core/contracts.py` (`ReceiptRequest`, `Receipt`, `VerifyResult`, all `extra='forbid'`),
  `app/core/settings.py` (`load_settings().secret`), the guard and audit middleware as they are.

## 4. Screens at 390 px and 1440 px

**`/app/seal` (S5).**
*390 px:* header (Back, title, the privacy line). Then one card, two big buttons: "Pick a picture or screenshot"
(primary) and "Add a link only" (secondary), with the hint that the picture is blurred at first. The moment a file is
picked, the card shows a pulsing placeholder with "Checking on this phone…" and "The first time takes a moment". Then
the picture card: the picture in a 4:3 rounded frame, blurred behind a content warning ("Hidden to protect you."), or
small and clear when the check says safe, with a Hide / Show toggle and "The check can be wrong". Under it, a fold-out
"Where did you see it? (optional)": link, platform chips (with Skip), account, first seen (a date), caption. Every
field can stay empty. Sticky bottom bar: **Seal** (one primary action, disabled until the check has answered, at most
8 s) and "Not now" under it.
After Seal: the **seal moment**: a lock whose fingerprint path draws itself, the shackle closes, then the chip pops:
"Sealed · 12:41", and under it "fingerprint 3f9a1c2b…". Then "It is not your fault. The decision is yours.", one card
"Time receipt: sends only the fingerprint, never the picture" with a button, and in the bottom bar "Seal another"
and "View evidence". If the file cannot be read: "We could not read this file. Try a screenshot instead.", nothing is
sealed, and the picker is offered again.
*1440 px:* the same screen in the 720 px column, with the picture card on the left and the optional details on the
right from 768 px; the bottom bar keeps its 720 px inner column.
*`?source=threat`:* the title is "Seal the threatening messages" and the item is stored with `source: 'threat'`.
*Link only:* no file, the context fields open at once, the link is required (it must start with http), Seal stores a
`link` item with no picture and no fingerprint.

**`/app/evidence` (list).**
*390 px:* header "Evidence", then one card per item, newest first: a 56 px picture on the left (clear only for `safe`
items and only while "Show pictures" is on; a neutral tile with a lock icon for everything else), the kind
(Screenshot, Picture, Link, Message), platform and account if any, the date, the badge "Sealed", and a tick badge
"Time receipt" when a receipt exists. Bottom bar: **Seal more**. Empty state: "Nothing is sealed yet."
*1440 px:* two columns of cards in the 720 px column.

**`/app/evidence/:id` (detail).**
*390 px:* header "Evidence" with the kind as subtitle. Picture card (same rule as the list, larger). Card
"Fingerprints": SHA-256 and pHash, monospace, broken over lines, each with a Copy button (a toast says "Copied.").
Card "Where you saw it": link (shown as text, never opened by the app), platform, account, first seen, caption; or
"Nothing added." Card "Record history": a timeline of this item's custody entries in order with a translated label
each, and on top the badge **"Chain intact"** from `caseStore.verifyCustody()` (or "Chain broken" in red if it ever
fails). Card "Time receipt" when there is one: server time and the signature's first characters. Bottom bar: **Run
signal check**, which opens `/app/signals/:id` (that page is Phase 2; today it shows its placeholder).
*1440 px:* picture and fingerprints on the left, context and history on the right.

**Hub tile** (built by `entry`): order 10, route `/app/seal`, icon `Fingerprint`, "Seal evidence" with one line of body.

## 5. Endpoints (spec 4.5)

| Method and path | Request | Response | Refuses |
|---|---|---|---|
| `POST /api/receipts` | `{sha256}` | `{sha256, serverTime, sig}`, `sig` = HMAC-SHA-256(secret, `sha256 + "|" + serverTime`) | not 64 lowercase hex, or any other field: 422 |
| `POST /api/receipts/verify` | `{sha256, serverTime, sig}` | `{valid}` | wrong shape: 422 |

The secret is the app's `settings.secret`; the comparison is constant-time; the server stores nothing (no table);
the audit log already records method, path template and status only. The client sends only the fingerprint, only when
the survivor taps, only through `core/api.ts`. Nothing in the slice calls `/verify`; it exists for the pack and the
partner view in Phase 3 and for anyone who wants to check a receipt.

## 6. Fail-closed rules, in one place

- Classifier error, model that cannot load, a run past 8 seconds, or an answer of the wrong shape: `unsure`, picture blurred.
- File that cannot be read or decoded, or a hash step that fails: nothing is sealed, nothing is sent, and the survivor is told.
- No active case or a locked session: nothing is sealed; a locked session is taken to the unlock screen by the shell.
- A picture is stored (encrypted, through `caseStore`) only when the label is `safe` (decision 2).
- The server is called only by the receipt button, and only with `{sha256}`.

## 7. Strings (`key`: bn / en)

All Bangla is a draft for native-speaker review (proposal 8.3), as everywhere in the app.

| key | bn | en |
|---|---|---|
| hub.title | প্রমাণ সিল করুন | Seal evidence |
| hub.body | ছবি বা স্ক্রিনশটের একটি ফিঙ্গারপ্রিন্ট এই ফোনেই রাখা হয়। ছবি কোথাও পাঠানো হয় না। | Keep the fingerprint of a picture or screenshot on this phone. The picture is never sent. |
| seal.title | প্রমাণ সিল করুন | Seal evidence |
| seal.titleThreat | হুমকির বার্তাগুলো সিল করুন | Seal the threatening messages |
| seal.privacy | ছবিটি আপনার ফোনেই থাকে। আমরা শুধু একটি "ফিঙ্গারপ্রিন্ট" রাখি। | The picture stays on your phone. We keep only a "fingerprint". |
| seal.pick | ছবি বা স্ক্রিনশট বেছে নিন | Pick a picture or screenshot |
| seal.linkOnly | শুধু লিংক যোগ করুন | Add a link only |
| seal.pickHint | ছবি আগে ঝাপসা দেখানো হয়। | The picture is blurred at first. |
| seal.checking | এই ফোনেই পরীক্ষা চলছে… | Checking on this phone… |
| seal.checkFirst | প্রথমবার একটু সময় লাগে। | The first time takes a moment. |
| seal.hidden | আপনার সুরক্ষার জন্য ছবিটি লুকানো। | Hidden to protect you. |
| seal.hiddenWhy | এই ফোনের পরীক্ষা নিশ্চিত হতে পারেনি যে ছবিটি নিরাপদ। | The check on this phone could not confirm that this picture is safe. |
| seal.shown | এই ফোনের পরীক্ষায় নগ্নতা পাওয়া যায়নি। | The check on this phone found no nudity. |
| seal.shownWhy | পরীক্ষা ভুল হতে পারে। চাইলে ছবিটি লুকিয়ে রাখুন। | The check can be wrong. You can keep the picture hidden. |
| seal.show | ছবি দেখান | Show picture |
| seal.hide | ছবি লুকান | Hide picture |
| seal.contextTitle | এটি কোথায় দেখেছেন? (ঐচ্ছিক) | Where did you see it? (optional) |
| ctx.link | লিংক | Link |
| ctx.linkHint | পোস্ট বা প্রোফাইলের পাবলিক লিংক। আপনি না বলা পর্যন্ত কিছুই পাঠানো হয় না। | A public link to the post or profile. Nothing is sent until you say so. |
| ctx.linkError | এটি লিংকের মতো দেখাচ্ছে না। | This does not look like a link. |
| ctx.linkNeeded | একটি লিংক দিন। | Add a link. |
| ctx.platform | প্ল্যাটফর্ম | Platform |
| ctx.account | অ্যাকাউন্ট | Account |
| ctx.accountHint | যেমন @name | For example @name |
| ctx.firstSeen | প্রথম কবে দেখেছেন | First seen |
| ctx.caption | ক্যাপশন | Caption |
| ctx.captionHint | প্রয়োজন হলে লিখুন। নাম বা ঠিকানা লিখবেন না। | Only if you want to. Do not write names or addresses. |
| platform.facebook … platform.other | ফেসবুক, টেলিগ্রাম, হোয়াটসঅ্যাপ, ইমো, ইনস্টাগ্রাম, টিকটক, এক্স, ওয়েবসাইট, অন্যান্য | Facebook, Telegram, WhatsApp, imo, Instagram, TikTok, X, Website, Other |
| seal.seal | সিল করুন | Seal |
| seal.reassure | এটি আপনার দোষ নয়। সিদ্ধান্ত আপনার। | It is not your fault. The decision is yours. |
| seal.fingerprint | ফিঙ্গারপ্রিন্ট | Fingerprint |
| seal.sealedBody | প্রমাণটি এই ফোনে নিরাপদে রাখা হয়েছে। রিপোর্ট করবেন কি না, পরে ঠিক করুন। | Your evidence is kept safe on this phone. You can decide about reporting later. |
| seal.receiptTitle | সময়ের রসিদ | Time receipt |
| seal.receiptBody | শুধু ফিঙ্গারপ্রিন্টটি পাঠানো হয়। ছবি কখনো নয়। | Sends only the fingerprint. Never the picture. |
| seal.receiptGet | সময়ের রসিদ নিন | Get a time receipt |
| seal.receiptSending | পাঠানো হচ্ছে… | Sending… |
| seal.receiptOk | রসিদ পাওয়া গেছে। | Receipt received. |
| seal.receiptFailed | এখন রসিদ পাওয়া যায়নি। প্রমাণ এখনও এই ফোনে নিরাপদ। | No receipt right now. Your evidence is still safe on this phone. |
| seal.sealAnother | আরেকটি সিল করুন | Seal another |
| seal.viewEvidence | প্রমাণ দেখুন | View evidence |
| seal.couldNotRead | এই ফাইলটি পড়া যায়নি। পরিবর্তে একটি স্ক্রিনশট দিন। | We could not read this file. Try a screenshot instead. |
| seal.failed | সিল করা যায়নি। আবার চেষ্টা করুন। | We could not seal this. Try again. |
| list.title | প্রমাণ | Evidence |
| list.empty | এখনো কিছু সিল করা হয়নি। | Nothing is sealed yet. |
| list.emptyBody | একটি স্ক্রিনশট বা ছবি দিয়ে শুরু করুন। | Start with a screenshot or a picture. |
| list.sealMore | আরও সিল করুন | Seal more |
| list.receipt | সময়ের রসিদ আছে | Time receipt |
| list.showPictures / list.hidePictures | ছবি দেখান / ছবি লুকান | Show pictures / Hide pictures |
| kind.image / kind.screenshot / kind.link / kind.message | ছবি / স্ক্রিনশট / লিংক / বার্তা | Picture / Screenshot / Link / Message |
| detail.fingerprints | ফিঙ্গারপ্রিন্ট | Fingerprints |
| detail.copy | কপি করুন | Copy |
| detail.copySha / detail.copyPhash | SHA-256 কপি করুন / pHash কপি করুন | Copy SHA-256 / Copy pHash |
| detail.copied / detail.copyFailed | কপি হয়েছে। / কপি করা যায়নি। | Copied. / Could not copy. |
| detail.context | কোথায় দেখেছেন | Where you saw it |
| detail.nothing | কিছু যোগ করা হয়নি। | Nothing added. |
| detail.history | রেকর্ডের ইতিহাস | Record history |
| detail.chainOk / detail.chainBroken | রেকর্ড অক্ষত / রেকর্ড আর অক্ষত নেই | Chain intact / Chain broken |
| detail.receipt | সময়ের রসিদ | Time receipt |
| detail.serverTime / detail.signature | সার্ভারের সময় / স্বাক্ষর | Server time / Signature |
| detail.signals | সংকেত পরীক্ষা চালান | Run signal check |
| action.* (9 custody actions) | সিল করা হয়েছে, তথ্য যোগ হয়েছে, সময়ের রসিদ যুক্ত হয়েছে, সংকেত পরীক্ষা চলেছে, প্যাকে যোগ হয়েছে, প্যাক থেকে বাদ পড়েছে, বের করা হয়েছে, মিল অনুমোদিত, মুছে ফেলা হয়েছে | Sealed, Details added, Time receipt attached, Signal check run, Added to pack, Removed from pack, Exported, Match approved, Deleted |

Digits and dates always through `num`, `date`, `time` (Bangla digits on Bangla screens). The `placeholder` key goes away.
Custody `detail` strings are data inside the hash chain and stay short English, like the store's own
(`sha256 of file recorded`); the screen shows the translated action, as the seed's entries already do.

## 8. Fixtures and `pairs.json`

`apps/web/src/modules/seal/fixtures/`: `original.png` (a generated landscape, nobody in it), `reencode-q60.jpg`,
`crop.png` (98 % kept), `crop-90.png`, `screenshot-of-screenshot.png`, `unrelated-1.png` to `unrelated-4.png`, and
`pairs.json`, which stores every picture's measured pHash and each pair's measured distance with what it should prove:
`likely` (within 10), `possible` (within 14), `unrelated` (above 18), or `notRecognised` (a known limit: above 18
although it is the same picture). P2's clustering tests can read the same file.

## 9. Animations

`sealLock` after sealing (the signature moment, at most 1.4 s: the fingerprint path draws 0.8 s, the shackle closes on
a spring, the chip "Sealed · 12:41" pops); `stagger` on the custody timeline; `press` comes with `Button`. With reduced
motion every one is a 0.2 s fade and the seal moment shows its end state (`useMotion()` already does this).

## 10. Tests

| Test | Where | Proves |
|---|---|---|
| T-FAILCLOSED | Vitest `lib/classify.test.ts` | 0.25 and 0.10 limits; a missing class, a duplicate, NaN or a bad shape is `unsure`; a model that throws is `unsure`; a run past the timeout is `unsure` (fake timers) and never rejects |
| T-FAILCLOSED | Vitest `lib/seal.test.ts` | a corrupt file gives "We could not read this file. Try a screenshot instead." and writes nothing and sends nothing; a failed hash seals nothing; a happy seal stores the item with both fingerprints and appends `sealed` and `context_added`; a picture that is not `safe` stores no blob; the receipt stores only a valid answer and appends `receipt_attached`; a refused or invalid answer changes nothing |
| T-PHASH | Vitest `fixtures/pairs.test.ts` | every distance in `pairs.json` equals `hamming()` of the stored hashes; families within 10, unrelated above 18 |
| T-I18N (core) | Vitest | `en` and `bn` have identical keys |
| receipts | pytest `tests/receipts/test_receipts.py` | happy path; the signature is the documented HMAC; a real receipt verifies; a tampered hash, time or signature fails; not 64 lowercase hex, a missing or an extra field is 422; an image body is 415; the hash is not written anywhere in the database |
| e2e | Playwright `e2e/p1-sara.spec.ts`, both projects | S1 loaded, a fixture sealed through the real file input with the real model: the Seal button enables, the sealed chip with the time is visible, the custody log shows 2 or more entries for it, no horizontal scroll; **T-NOUPLOAD** with `assertNoImageUpload` and `assertOnlyLocalhost`; the family hashes recomputed in the page equal `pairs.json`; the list and the detail render |

## 11. Risks

1. **The model on a slow phone.** The first load took 3.6 s here in software rendering; on a phone it can be longer. So
   loading starts as soon as the Seal screen opens, and after 8 s the answer is `unsure`: never blocked, only blurred.
   The "under 3 s" acceptance is measured on a real phone in Phase 5.
2. **A missed picture cannot be measured** with neutral fixtures. No accuracy number is claimed; the Hide toggle and
   the content warning are always there; the limits are written in `calibration.md`.
3. **`Skeleton`** is not in `core/ui` until `phase-0b` (about 12:30). A local placeholder stands in and is swapped.
4. **The merge of `phase-0b`** (`git fetch origin && git merge origin/main`): different paths, so no conflict.
5. **Bangla** is a draft until a native speaker reads it aloud.
6. **The generated bundle is loaded by URL** (`import()` of a variable, marked for Vite to leave alone). A wrong
   path would fail at run time only, so the e2e seals a fixture with the real model on every run, and a model that
   cannot load answers `unsure`, never a crash.
7. **Custody `detail` text is hashed into the chain**, so it is fixed English data, short, with no names or captions
   (only which fields were added). The screen translates the action, not the detail.

## 12. Order of work

1. Receipts API with its pytest (small, independent).
2. `lib/seal.ts` and `lib/classify.ts` with T-FAILCLOSED, on a fake classifier.
3. The model files (generator script), the loader, then the scores on the fixtures for `decisions.md`.
4. Fixtures, `pairs.json`, T-PHASH, the final table in `calibration.md`.
5. Seal screen with its components and strings.
6. Evidence list and detail.
7. Hub tile. e2e with T-NOUPLOAD.
8. `phase-0b` merge, screenshots at 390 and 1440 in both languages, `npm run check`, `npm run own`, `code-review low`,
   `simplify`, `security-review`, `progress.md`, PR by 16:30.

## 13. The 13:00 cut line drops

The crop and screenshot-of-screenshot fixtures (original and re-encode stay), and the `/verify` endpoint.
