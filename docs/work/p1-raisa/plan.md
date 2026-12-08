# p1-raisa plan: Legal routing and plan (module `legal`)

**Skills loaded:** `deeptrace-ui` (read from `.claude/skills/deeptrace-ui/SKILL.md`, wins every design question). `frontend-design` and `ponytail` are not installed on this machine, so I follow what CLAUDE.md says about them: smallest complete change, tests only where a wrong answer would embarrass us live.
**Base:** `p1/raisa` from `phase-0`. Until `phase-0b` exists I use only the primitives that are in `phase-0`: Button, Card, PageHeader, Sheet, StatusBadge, BottomActionBar, plus `num` and `date`.

## Files (all inside `apps/web/src/modules/legal/**`, `apps/web/e2e/p1-raisa.spec.ts`, `docs/work/p1-raisa/**`)
| File | What |
|---|---|
| `data/rules.yaml` | `version`, `last_verified`, `signed_off_by: "pending counsel review"`, R1 to R16. Each rule has `if` (the 5.2 condition as text a lawyer can read), `then` and `why` (bn and en), `ref` (the proposal's [n]) and `cards` (the law cards it brings) |
| `data/cards.yaml` | All ten cards (`csa-2 csa-25 csa-30-46 csa-40 pca-4 pca-8 evidence-65b no-mediation child pdpo`). Each has a bn and en title, "what it means for you" and "what to do", the citation with its [n], `last_verified`, and the disclaimer (a shared string) |
| `data/services.yaml` | 999, 109, 1098, PCSW 01320000888 with cybersupport.women@police.gov.bd, NLASO 16699, Bangladesh Bank 16236, StopNCII (stopncii.org), Take It Down, the university committee and Amader Kotha. The last three are listed **by name only**, because the proposal gives no number for them. Each has an owner, hours, cost, `last_verified`, `phone_verified` and a ref |
| `lib/data.ts` | Parses the three files (Vite `?raw` + the installed `yaml` package), with types, `isStale(date, now)` (over 90 days old) and `legalCardTitle(id, lang)` |
| `lib/route.ts` | The pure `route(triage, extras)`. It returns `{firedRules, steps, more, legalCardIds, mediationAllowed: false}`. The 16 conditions are TypeScript predicates keyed by rule id; the step catalogue, ordering and floor follow 5.2 exactly |
| `lib/plan.ts` | `refreshPlan()`: reads the active case, its evidence and the in-memory `danger`/`under18`, calls `route`, keeps the survivor's "done" marks, and calls `caseStore.setPlan` (which emits `plan:updated`) |
| `module.ts` | Routes unchanged. Adds `hubTiles` ("Your plan"), `api: { route, legalCardTitle }`, `demo.contribute` (which builds the scenario's plan) and listeners on `triage:updated` and `evidence:sealed` |
| `pages/PlanPage.tsx`, `LawPage.tsx`, `LawCardIdPage.tsx`, `FamilyCardPage.tsx`, `ServicesPage.tsx`, `AuthorisationPage.tsx` | Replace the placeholders; each keeps its default export |
| `components/` | `StepCard`, `WhySheet`, `StaleChip`, `ServiceCard`, `LawCardView`: variants built from the core primitives |
| `print.css` | Print rules for the family card and the authorisation: show only `.legal-print`, hide the app chrome |
| `i18n/en.json`, `i18n/bn.json` | Every screen string, with identical keys |
| `lib/route.test.ts`, `lib/data.test.ts` | T-RULES, T-SCEN, T-R10, T-STALE, and a data check (every number appears in the proposal) |
| `e2e/p1-raisa.spec.ts` | The Playwright checks of the brief |

## Contracts and core used
`TriageAnswers`, `RouteExtras`, `Plan`, `PlanStep`, `RuleId` (contracts.ts) · `caseStore.getActiveCase / listEvidence / getPlan / setPlan` · `bus.on('triage:updated' | 'evidence:sealed' | 'plan:updated')` · `useUi` (lang, danger, under18) · `SCENARIOS` (for the scenario extras in `demo.contribute` and for T-SCEN) · core/ui primitives. **No contract patch needed.** `seal_evidence.done` needs to know whether evidence exists, so `route` takes `extras & { hasEvidence?: boolean }`, a local type that widens `RouteExtras` without changing it.

## Engine (spec 5.2, literally)
- Fired rules use the 5.2 conditions. If R2 fires, the result is R2 (plus R1 if danger) and `child_path` (after `danger_call`), with no floor.
- The steps are every catalogue step whose rule fired, sorted by class (0 urgent, 1 wish, 2 support), then by where its wish sits in `triage.wishes`, then by catalogue order. The first five become `steps` and the rest `more`. `seal_evidence.done` is true when evidence exists.
- **Floor:** with fewer than two steps (except the child path), append `seal_evidence` if absent, then `helplines`.
- `route` steps open an app screen (`do_it_for_me`); `tel` (109) and `external` (stopncii.org) steps are `ill_do_it`. Every step's `titleKey`, `who` and `when` are `legal` i18n keys: `step.<id>.title / .who / .when / .what`.
- `legalCardIds` is the union of the `cards` of the fired rules, in rule order (for example R4 brings csa-2 and csa-25, R7 csa-40, R10 no-mediation, R2 child).

## Screens (390 px first; 1440 px is the 720 px app column)
- **`/app/plan` (S7):** header "Your plan", with "N steps, based on your answers" under it. **390:** a calm banner in green on soft green (never red), "Mediation is not used for image abuse cases" → `/app/law/no-mediation`, shown when R10 fired. Then numbered step cards: a number disc, the title, a "who · when" line, one line on what happens, and a full-width "Do it for me" button, or "Open" plus "I will do it" (mark done) for an `ill_do_it` step. A done step shows a "Done" badge. "More steps" (`more`) sits in a small list under the cards. Under the cards: "Why am I seeing this?" (secondary button → sheet) and the text link "Not ready to decide?" (→ sheet: keep what you have → `/app/seal`, call 109, come back any time; R11). A link row at the bottom: Law cards · Services · Family card. **1440:** the same column, centred. **The why sheet:** every fired rule as "R4 · what it does · why · [3]", the rules version and "pending counsel review". With no answers it says "No answers were given, so this is the starting plan."
- **`/app/law`:** "Know the law". The cards for this plan come first ("For your situation"), then "All cards". Each card shows its title, the citation and the stale chip if any, and links to its detail. "Legal information, not legal advice" sits at the top.
- **`/app/law/:cardId`:** the title (display font), the citation line, "Last verified <date>" plus the stale chip, two sections ("What it means for you", "What to do"), a disclaimer panel, and "Ask a lawyer (free): 16699" as a `tel:` button. csa-40 adds "Helper? Written authorisation" → `/app/authorisation`. An unknown id shows "We could not find this card" and a link back to the list.
- **`/app/family-card`:** one printable page. The headline from Appendix C in large Bangla, "ছবি আসল হোক বা নকল, তা ছড়ানো বা ছড়ানোর ভয় দেখানো অপরাধ হতে পারে।", then "It is not their fault." Then three "what you can do" lines (stay with them, do not share or forward it, do not blame), the law line (CSA 2026 s.2 and s.25 [3]) and 109 / 16699. Below: a Print button (`window.print()`). The card text stays in Bangla even when the app is in English, with an English line under each, because it is made to be handed to a Bangla-speaking family.
- **`/app/services`:** "Help and services". One card per service: the name, what it does, a large `tel:` button (or "Listed by name only. No verified number yet."), hours, cost, "Checked <date>", a "Phone-verified" or "Not yet phone-verified" badge, the stale chip, and the email or website if the proposal gives one. 999 comes first. 1440: the same column.
- **`/app/authorisation`:** the CSA s.40 written-authorisation template, with blanks only (no real names): who authorises, which helper, the matter, the date, two signature lines, and a note that a lawyer should check it before use (Appendix A item 2). Print button (cut-line item).

## Strings (key: bn / en, the main ones; every key exists in both files)
`hub.title`: আপনার পরিকল্পনা / Your plan · `hub.body`: আপনার উত্তর থেকে পরের ধাপগুলো / Next steps from your answers · `plan.title`: আপনার পরিকল্পনা / Your plan · `plan.count`: আপনার উত্তর অনুযায়ী {{n}}টি ধাপ / {{n}} steps, based on your answers · `plan.doIt`: আমার হয়ে করুন / Do it for me · `plan.illDoIt`: আমি নিজে করব / I will do it · `plan.open`: খুলুন / Open · `plan.done`: হয়ে গেছে / Done · `plan.more`: আরও ধাপ / More steps · `plan.why`: কেন এটি দেখছি? / Why am I seeing this? · `plan.notReady`: এখনই সিদ্ধান্ত নিতে চান না? / Not ready to decide? · `plan.mediation`: ছবি দিয়ে নির্যাতনের ক্ষেত্রে মধ্যস্থতা (আপস) ব্যবহার করা হয় না। / Mediation is not used for image abuse cases. · `why.empty`: কোনো উত্তর দেওয়া হয়নি, তাই এটি শুরুর পরিকল্পনা। / No answers were given, so this is the starting plan. · `why.version`: নিয়মের সংস্করণ {{v}} / Rules version {{v}} · `why.signoff`: আইনজীবীর যাচাই বাকি / Pending counsel review · `law.title`: আইন জানুন / Know the law · `law.disclaimer`: এটি আইনি তথ্য, আইনি পরামর্শ নয়। / Legal information, not legal advice. · `law.means`: আপনার জন্য এর অর্থ / What it means for you · `law.todo`: যা করতে পারেন / What to do · `law.verified`: শেষ যাচাই {{d}} / Last verified {{d}} · `stale`: আবার যাচাই করা দরকার / Needs re-checking · `law.askLawyer`: বিনামূল্যে আইনি সহায়তা: ১৬৬৯৯ / Free legal aid: 16699 · `services.title`: সহায়তা ও সেবা / Help and services · `services.nameOnly`: শুধু নাম দেওয়া হলো, যাচাই করা নম্বর এখনও নেই। / Listed by name only. No verified number yet. · `services.phoneVerified`: ফোনে যাচাই করা / Phone-verified · `services.notPhoneVerified`: এখনও ফোনে যাচাই হয়নি / Not yet phone-verified · `family.title`: পরিবারের জন্য / For the family · `family.notFault`: এটি তার দোষ নয়। / It is not their fault. · `family.print` / `auth.print`: প্রিন্ট করুন / Print · `auth.title`: লিখিত অনুমতিপত্র (সাইবার সুরক্ষা আইন, ধারা ৪০) / Written authorisation (CSA s.40), plus the `step.<id>.*` texts for all 15 steps. The card and service texts live in the YAML files in bn and en (data, not UI chrome). All Bangla is a draft for my read-aloud.

## Endpoints
None. The module is client-only; the plan is stored through `caseStore`.

## Tests
- **Vitest, `lib/route.test.ts`:**
  - T-RULES: each of R1 to R16 fires for its minimal triage. The empty triage, and `helping_someone` with `not_sure`, give `seal_evidence` and `helplines`.
  - T-SCEN: for each of the six `SCENARIOS`, the fired rules and step ids equal `expectedRules` and `expectedSteps`, with `seal_evidence` done whenever the scenario has evidence.
  - T-R10: for all 32 subsets of the five situations, R10 fires exactly when an abuse situation is present, no step id mentions mediation, and `mediationAllowed === false`.
- **Vitest, `lib/data.test.ts`:**
  - T-STALE: a card verified 91 days ago is stale, one from 89 days ago is not.
  - Data checks: there are 16 rules, all 10 card ids, and every rule's cards exist.
  - Every phone number in `services.yaml` is in the proposal's list (999 109 1098 01320000888 16699 16236).
- **Playwright, `e2e/p1-raisa.spec.ts` (mobile and desktop projects):**
  - S1 gives 4 steps, the R10 banner and a "why" sheet that opens.
  - A fresh case with everything skipped shows `seal_evidence` and `helplines`.
  - The family card has a Print button.
  - Services shows 16699 with no horizontal scroll.

## Risks
- The listener on `triage:updated` runs while the vault is locked or no case exists. `refreshPlan` then does nothing (try/catch), and the plan page builds the plan on open if none is saved.
- During seeding, `triage:updated` fires before the evidence exists, so `demo.contribute` rebuilds the plan at the end. That makes `seal_evidence` show as done.
- Print hides the shell chrome only through my own `print.css` (I may not edit the shells).
- The Bangla is my draft; I read it aloud before the PR.
- `last_verified` for the law cards is 2026-12-01: the proposal says the primary texts were read in December 2026, and I record this in decisions.md. `phone_verified` is false everywhere, because Appendix A item 8 is still open. That is honest, and it is shown.

## Order of work
1. Data YAML, then `lib/data.ts`, then `lib/route.ts` with its tests (T-RULES, T-SCEN, T-R10, T-STALE) green.
2. `lib/plan.ts` and `module.ts` (listeners, contribute, api, hub tile).
3. PlanPage with the why sheet and the not-ready sheet, then LawPage and LawCardIdPage, then ServicesPage, then FamilyCardPage, then AuthorisationPage.
4. The e2e spec, screenshots at 390 and 1440 in bn and en, `npm run check`, `npm run own`.
5. progress.md, the review, then push.

## The 13:00 cut line drops (only if less than half is done)
- The cards beyond `csa-25 csa-40 pca-4 evidence-65b no-mediation child` (`csa-2`, `csa-30-46`, `pca-8` and `pdpo` would wait for P2).
- The authorisation print view.
