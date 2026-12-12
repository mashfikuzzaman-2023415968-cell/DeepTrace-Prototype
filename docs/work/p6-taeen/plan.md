# p6-taeen plan: the selected concept (spec 8.6, CP-14)

Skills: deeptrace-ui (all screens), ponytail full, code-review, simplify, security-review (analysis, discover).
Order and tests follow the spec 8.6 build table; each step ends green.

| # | Step | Where | Tests |
|---|---|---|---|
| 1 | CP-14 and the AI service (in-memory, consent header, 5 MB, fail closed) | `apps/api/app/modules/analysis`, guard | T-AI-STATES, T-AI-NOSTORE, T-AI-FALLBACK, T-GUARD-AI |
| 2 | AI layer on `/app/signals/:id` (unticked consent, state, band, reasons, model card) | signals | e2e AI check |
| 3 | Authorised collection, Find copies `/app/discover`, Add to my case | `apps/api/app/modules/discover`, discover, spread | T-DISCOVER, T-BYURL, e2e |
| 4 | Source graph: edited-copy edge, Earliest observed | spread | T-EARLIEST |
| 5 | Emergency window and header button | entry, core shells | T-EMERGENCY |
| 6 | Response assistant `/app/assist` | assist | T-ASSIST, T-EMERGENCY-KW |
| 7 | Redaction review in the pack; hand-over uses it | pack, partner, core store | T-REDACT |
| 8 | Prevention, identity exposure (R17), no gender question, home six steps and A-F, `/demo` button, deletion policy | prevent, entry, threat, legal, home, demo, privacy | T-PREVENT, T-R17, T-DELPOLICY, home test |
| 9 | Prove: full suites, e2e on mobile and desktop, offline demo, reviews | `e2e/p6-taeen.spec.ts` | check:all |

Screens checked at 390x844 and 1440x900 in bn and en. Risks: model load time (warm-up on `GET /model`), model absent
(falls back to cannot assess), redesign merge conflicts (Sara's quiet-dawn merged first).
