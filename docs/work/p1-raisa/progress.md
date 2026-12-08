# p1-raisa progress (Tue 8 Dec 2026)

## Built (everything in the brief; nothing cut)
- **Data** in `modules/legal/data/`:
  - `rules.yaml`: R1 to R16 with `if`, `then`, `why`, `ref`, `cards`; version `2026-12-08.1`; signed off by "pending counsel review".
  - `cards.yaml`: all ten cards in bn and en, with citations [n] and `last_verified`.
  - `services.yaml`: 10 entries, with numbers only from the proposal.
- **Engine** `lib/route.ts`: pure, by spec 5.2. `mediationAllowed: false` is a literal type, and there is no mediation step in the catalogue. Exported as `legal.api.route`, with `legal.api.legalCardTitle`.
- **Plan wiring** `lib/plan.ts`:
  - Rebuilds the plan on `triage:updated` and `evidence:sealed`, and in `demo.contribute`. Rebuilds run one after another, never in parallel. Done marks are kept.
  - Saves with `caseStore.setPlan`, which emits `plan:updated`.
  - The plan page builds the plan on open if none is saved. With no case, it shows the starting plan, never a blank screen.
- **Screens:**
  - `/app/plan`: numbered step cards (who · when · what), "Do it for me" or "I will do it", a calm R10 banner linking to `no-mediation`, a "Why am I seeing this?" sheet (rules, then/why, refs, law cards, version, sign-off), and a "Not ready to decide?" sheet (seal, 109).
  - `/app/law` ("For your situation" first) and `/app/law/:cardId` (citation, last verified, stale chip, disclaimer, `tel:16699`; csa-40 links to the authorisation).
  - `/app/services`.
  - `/app/family-card`: large Bangla, Print.
  - `/app/authorisation`: s.40 template with blanks, Print.
- **Hub tile** "Your plan" (order 20).

## Checks
- Vitest, 33 tests:
  - T-RULES: 16 rules, the empty triage and `helping_someone` with `not_sure`, R2 alone, the 5-step cap, modes.
  - T-SCEN: all six scenarios exactly as in table 5.1.
  - T-R10: all 32 subsets.
  - T-STALE: 91 days stale, 89 not.
  - Data checks: every phone number is one the proposal gives.
- Playwright `e2e/p1-raisa.spec.ts`: 8 of 8 on mobile and desktop.
  - S1 shows 4 steps and the R10 banner, and the "why" sheet opens.
  - A skipped intake shows `seal_evidence` and `helplines`.
  - The family card has a Print button.
  - Services shows `tel:16699`, name-only entries have no number, and there is no horizontal scroll.
- Live in the dev app, each scenario's plan matches 5.1:
  - S1: platform_report, seal_evidence (done), pcsw_pack, family_card.
  - S2: threat_path, seal_evidence, pcsw_pack.
  - S4: sextortion_mode, threat_path, seal_evidence, pcsw_pack.
  - S5: platform_report, pcsw_pack, s40_route, family_card, authorisation.
  - S6: platform_report, seal_evidence, pcsw_pack, committee.
  - S3 creates no case, so the child path is Taeen's screen; `route` gives R2 and `child_path`.
- No horizontal scroll on any legal screen at 390 or 1440, in bn or en.

## Screenshots (`img/`)
`{plan,law,law-csa-25,services,family-card,authorisation}-{390,1440}-{bn,en}.png` (24 files), taken with S1 loaded.

## Known issues
- S2, S4 and S6 have no seeded evidence in the `phase-0` scenarios (their records are `null`, due in late P0), so their `seal_evidence` is not yet shown as done in the live app. T-SCEN passes evidence in, as table 5.1 assumes. Once Salwa's records land, the app will show it as done with no change on my side.
- Every Bangla string is a draft. **To do (Raisa): read each card, the family card and the plan steps aloud once** (acceptance item); native-speaker and expert review in P5.
- Legal facts are not signed off by counsel (Appendix A items 1 to 9); the "why" sheet says so.

## Hand-off note for Phase 2
- The threat module (P2, mine) can call `getModuleApi<{ route: typeof route }>('legal')?.route(triage, extras)`. Store module data in `case.ext['legal']` if needed; the plan itself is in `caseStore.getPlan()`.
- To add a step: add a catalogue row and `STEP_RULES` in `lib/route.ts`, plus `step.<id>.*` strings in both JSON files. T-SCEN will say whether the scenarios changed.
