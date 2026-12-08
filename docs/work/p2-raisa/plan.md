# p2-raisa · Threat response (module `threat`) · plan

## In five lines
1. A survivor who is being threatened, before or after anything is shared, says what is happening with taps only (B1), checks her safety (B2), seals the threats (B3), secures her accounts (B4) and gets a rule-based plan with legal routes and report text (B5, B6).
2. Demo beat 2 (S2 Shathi, shared phone: seal a threat, then the registry entry as Survivor-reported) and S4 (Tanvir: "already paid" shows the 16236 card and "it is not your fault").
3. It reads the case triage, the evidence (`source: 'threat'`) and the registry through `caseStore`. It writes `case.ext.threat` and one registry entry per account, labelled `survivor_reported`. Every write goes through `caseStore`.
4. It uses the `legal` api (`getModuleApi('legal').route`) for the fired rules and `legalCardTitle` for the CSA s.25 and PCA s.8(2) cards.
5. Who reads it: Taeen's registry screen and pack read the registry entry; the `legal` plan's `threat_path` and `sextortion_mode` steps link here.

## Skills loaded
`deeptrace-ui` (read from `.claude/skills/deeptrace-ui/SKILL.md`; it wins any conflict). `frontend-design` and `ponytail` are not installed on this machine, so I follow CLAUDE.md's wording of them: smallest complete change, and a test only for logic that could embarrass us live.

## Files (all inside the slice paths)
- `modules/threat/module.ts`:
  - Adds the hub tile "Someone is threatening me" (order 15, icon `ShieldAlert`).
  - Adds `api: { threatPlan }`.
  - Routes stay as they are.
- `modules/threat/data/platforms.yaml`:
  - Seven platforms, each with its five checklist items.
  - Each item has a `url` only if I opened the page and confirmed it exists on the platform's own domain; otherwise it falls back to the platform's verified general help or security page.
  - Fields: `verified_by_hand: false` and `last_verified`. Every link shows "To verify" until the hand check on Thursday.
- `modules/threat/lib/store.ts`:
  - `ThreatExt { kinds: ('share'|'money'|'more')[]; paid?: boolean; closeBy?: 'yes'|'no'; checklist: Record<string, true> }`.
  - `loadThreat()` reads the ext.
  - `saveThreat(patch)` merges into `case.ext.threat`. It writes nothing when `under18` is on, because the child path writes nothing.
  - `addSurvivorReported(evidence[])` calls `caseStore.upsertRegistry` with exactly one label, `survivor_reported`.
- `modules/threat/lib/plan.ts`:
  - `threatPlan({ triage, ext, under18, danger })` is pure. It returns `{ now: Item[], later: Item[], firedRules, fallback }`.
  - It merges the B1 answers into the triage (share adds `threat_to_share`; money, more or paid add `money_demand`), then calls `legal.api.route`.
  - Items come from the fired rules:
    - R5: `dont_pay`, plus `bank_16236` when paid.
    - R15: `keep_chat`, `seal`, `block`, `report`, `secure`; then `stopncii` for adults with the original, or `take_it_down` and 1098 for under 18.
    - R6 / R15: `pcsw`.
    - Always: `nlaso`.
    - R2 (child): only `take_it_down`, 1098 and 109.
  - Each item has `alerts: boolean`; `block` and `secure` are true, since changing a password or blocking can be noticed. With `closeBy` 'yes' or `triage.sharedPhone`, those items move into `later`.
  - If the legal api is missing or throws, `fallback: true` and the page shows only the helplines (fail closed).
- `modules/threat/lib/plan.test.ts`: T-THREAT.
- `modules/threat/components/bits.tsx`: `Page`, `LeaveNow` (the large QuickExit button, promoted when `closeBy` is 'yes') and `ToVerify`.
- `pages/ThreatPage.tsx`: B1 plus B3 and the registry offer.
- `pages/ThreatSafetyPage.tsx`: B2.
- `pages/ThreatAccountsPage.tsx`: B4.
- `pages/ThreatPreventPage.tsx`: B5 and B6, plus the report text.
- `i18n/en.json`, `i18n/bn.json`.
- `e2e/p2-raisa.spec.ts`.
- `docs/work/p2-raisa/{plan,decisions,progress,phone-check}.md` and `img/`.

## Contracts and core used
- `caseStore`:
  - `getActiveCase`, `getExt`, `setExt('threat')`.
  - `listEvidence` (filtered to `source === 'threat'`).
  - `upsertRegistry`, `listRegistry`.
- `bus` (`registry:changed` and `evidence:sealed` redraw the page).
- `getModuleApi('legal')`.
- `useUi` (`under18`, `danger`).
- `quickExit` from `core/shells/QuickExit` (the same import as the entry child page).
- `core/ui`: PageHeader, Card, ChoiceChips, Button, BottomActionBar, Sheet, Accordion, StatusBadge, SimulatedBadge, EvidenceLabel, TextArea, `num`, `date`.
- No contract patch is needed.

## Screens (390 px first; 1440 px is the centred 720 px column)
- **/app/threat (B1 + B3):**
  - Header "What is happening?".
  - Multiple ChoiceChips with the four choices and Skip.
  - When "I already paid or sent" is chosen, a calm card appears: "It is not your fault" (Appendix C), then "do not pay or send more" and the Bangladesh Bank 16236 tel button [12].
  - Below that is the "Seal the threatening messages" card: the count of sealed threats and a button to `/app/seal?source=threat`.
  - For each account found in the sealed threats that is not yet in the registry, a card reads "Add this account to your registry as Survivor-reported", with the `EvidenceLabel` preview and Add / Not now. Once added, it shows the label.
  - BottomActionBar: Next goes to `/safety`; "Not now" goes to `/app/home`.
- **/app/threat/safety (B2):**
  - Danger first: "If you are in danger now, call 999." (Appendix C) with the 999 and 109 tel buttons.
  - Then "Does this person live with you or use your phone?" as Yes / No chips with Skip.
  - On Yes, a calm info panel ("we put steps that could alert them last") and the large ink "Leave quickly" button.
  - Next goes to `/accounts`.
- **/app/threat/accounts (B4):**
  - One Accordion row per platform, showing a progress count such as "2 of 5".
  - Inside each row are five 44 px check rows. Each has a help-page link and a "To verify" badge.
  - When `closeBy` is 'yes', a warning sits at the top: a password change can alert them.
  - Progress is saved on every tap, so it survives a reload. Next goes to `/prevent`.
- **/app/threat/prevent (B5 + B6):**
  - A "what we cannot promise" note (proposal 6.5).
  - A numbered "Now" list of cards (title, one line, action button).
  - A folded "Later, when it is safe" Accordion with a warning, shown only for a shared phone.
  - "Legal routes": the csa-25 and pca-8 cards linked to `/app/law/...`, PCSW 01320000888, NLASO 16699.
  - "Prepared report text": a read-only TextArea filled from the platform and account of the threat evidence, a Copy button, and a "Prepared" StatusBadge with a SimulatedBadge.
  - LeaveNow is shown when `closeBy` is 'yes'.

## Strings (key: bn / en; Bangla is a draft for the read-aloud)
- hub.title: আমাকে কেউ হুমকি দিচ্ছে / Someone is threatening me
- hub.body: প্রমাণ রাখুন, অ্যাকাউন্ট সুরক্ষিত করুন, পরের পদক্ষেপ জানুন। / Keep proof, secure your accounts, see what to do next.
- intake.title: কী হচ্ছে? / What is happening?
- intake.subtitle: যা মেলে সব বেছে নিন। পরে বদলাতে পারবেন। / Tap all that fit. You can change this later.
- intake.share: ছবি ছড়িয়ে দেওয়ার ভয় দেখাচ্ছে / They threaten to share pictures
- intake.money: টাকা চাইছে / They want money
- intake.more: আরও ছবি চাইছে / They want more pictures
- intake.paid: আমি এর মধ্যে টাকা দিয়েছি বা ছবি পাঠিয়েছি / I already paid or sent something
- paid.fault: এটি আপনার দোষ নয়। সিদ্ধান্ত আপনার। / It is not your fault. The decision is yours.
- paid.body: আর টাকা দেবেন না, আর ছবি পাঠাবেন না। যা ঘটেছে তা প্রমাণ হিসেবে রাখুন। / Do not pay or send more. Keep what happened as proof.
- paid.bank: মোবাইল ব্যাংকিংয়ে (MFS) টাকা গেলে বাংলাদেশ ব্যাংকের হটলাইনে জানান। / If the money went through mobile banking (MFS), tell the Bangladesh Bank hotline.
- call: {{n}} নম্বরে ফোন করুন / Call {{n}}
- seal.title / seal.body / seal.action / seal.count: হুমকির মেসেজগুলো সিল করুন / Seal the threatening messages; "চ্যাট মুছবেন না। স্ক্রিনশট সিল করলে সময় আর ফিঙ্গারপ্রিন্ট আপনার ফোনেই লক থাকে।" / "Do not delete the chat. Sealing a screenshot locks its time and fingerprint on this phone."; হুমকি সিল করুন / Seal a threat; {{n}}টি হুমকি সিল করা আছে / {{n}} threat(s) sealed
- registry.title / registry.body / registry.add / registry.added: এই অ্যাকাউন্টটি কি আপনার তালিকায় রাখবেন? / Add this account to your registry?; শুধু আপনার কেসের ভেতরে থাকে। / Stays inside your case only.; "নিজে জানানো" হিসেবে যোগ করুন / Add as Survivor-reported; তালিকায় যোগ হয়েছে / Added to your registry
- safety.title, safety.danger (Appendix C: এখনই বিপদে থাকলে ৯৯৯ নম্বরে ফোন করুন।), safety.closeQ (যে হুমকি দিচ্ছে, সে কি আপনার সাথে থাকে বা আপনার ফোন ব্যবহার করে? / Does this person live with you or use your phone?), safety.yes / safety.no, safety.closeYes (যেসব পদক্ষেপ তাকে সতর্ক করতে পারে, সেগুলো আমরা শেষে রাখব। / We will put steps that could alert them last.), leave (দ্রুত বের হন / Leave quickly)
- accounts.title / subtitle / progress / help / toVerify / alertWarn, plus item.password / twofactor / sessions / recovery / friends: পাসওয়ার্ড বদলান · টু-ফ্যাক্টর যাচাই চালু করুন · অচেনা ডিভাইস থেকে লগ আউট করুন · রিকভারি ইমেইল ও ফোন নম্বর দেখুন · কে আপনার বন্ধু তালিকা দেখতে পায় তা দেখুন / Change your password · Turn on two-factor authentication · Sign out unknown sessions · Check recovery email and phone · Check who can see your friend list
- prevent.title / subtitle / noPromise / later / laterWarn / legal / fallback; step.<id>.title and step.<id>.body for dont_pay, keep_chat, seal, block, report, secure, stopncii, take_it_down, child_line, bank, pcsw, nlaso
- report.title / text / copy / copied / prepared

## Endpoints
None. Everything stays on the device.

## Tests
- **T-THREAT (Vitest, `lib/plan.test.ts`):**
  - S2's answers with `closeBy` 'yes' (or `sharedPhone`): `block` and `secure` are absent from `now` and present at the end of `later`.
  - Without a shared phone, they are in `now`.
  - The already-paid path gives `bank` with tel 16236, and R5 fires.
  - Under 18 gives only `take_it_down`, `child_line` and 109, with no `stopncii`.
  - An adult without the original gets no `stopncii`.
  - A missing legal api gives `fallback`.
  - Every tel number is in the legal `services.yaml`.
- **Playwright (`p2-raisa.spec.ts`, mobile and desktop):**
  - S2: open `/app/threat`, the seal link has `source=threat`, add the account, and `caseStore.listRegistry()` holds one entry labelled `survivor_reported`.
  - S4: `/app/threat` shows "already paid" selected and a `tel:16236` button.
  - Checklist: tick 2 items, reload, `unlock` and `goInApp`, and the 2 items are still ticked.
  - No horizontal scroll on any of the four routes.

## Carry-over (first)
1. Read Taeen's entry Bangla aloud, then write either "entry Bangla OK" or an issue draft. `gh` is missing, so I write the draft to the scratch folder for you to paste.
2. `docs/work/p2-raisa/phone-check.md`: every number with what it is, its [n], and blank "called on / result" columns. Nothing is flipped.

## Risks
- **Platform help URLs:** I confirm each with a fetch, and use the platform's general help page when a specific one cannot be confirmed. All are marked "To verify".
- **Seal round-trip:** Sara's seal page returns to `/app/evidence/:id`, not to `/app/threat`, so the registry offer appears when the survivor comes back through the hub tile or the plan. The e2e test uses the S2 seeded threats.
- **The legal `/app/plan` still lists the alerting steps in its normal order:** the shared-phone reordering lives in the threat plan (FR-13.2). This is noted in decisions.md.
- **`gh` is not installed:** I give the PR compare link and the body file instead.

## Order
1. Carry-over.
2. Data and `lib/` with T-THREAT.
3. ThreatPage (B1 + B3).
4. Safety.
5. Prevent.
6. Accounts.
7. Hub tile.
8. e2e.
9. Screenshots at 390 and 1440 px in bn and en.
10. progress.md and decisions.md.
11. `/code-review low`.
12. `check` and `own`.
13. Push, then the PR link.

## 13:00 cut line
Drop the platforms beyond Facebook, WhatsApp, Telegram and Instagram (Messenger, Gmail, imo) and any report-text variants. Keep one template.
