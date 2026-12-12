# Guided Clarity: the Know the law section and the Law-Mate companion (plan)

Source: `F:\DeepTrace\lawsection_prompt.md` (the master spec). Branch `redesign/guided-clarity`, from `origin/main`
cea3b05. Frontend only, inside `apps/web/src/modules/home`. Kept: The Quiet Dawn tokens, the logo, every law,
citation and statutory reference, the Law-Mate backend and its contract, and the privacy and quick-exit rules.

## What the spec asks, and where it is built
| Spec | Built in |
|---|---|
| 4: landing (eyebrow, heading, layered-document art, compact source-and-review strip with an expandable sources and updates panel, visible disclaimer) | `LawHub.tsx` (TrustStrip), `LawCompassArt.tsx`, additive props in `Section.tsx` |
| 5: four destinations (Find guidance, Explore laws, Take action, Support network); Law-Mate floating, its old route still working | `law.ts` `DESTINATIONS`, `LawHub.tsx` (hash routes `#law-<view>`, `#law-mate` opens the companion) |
| 6: six situation categories, every original situation mapped, back, change and not-sure controls, the under-18 question first, 3 / 2 / 1 columns | `law.ts` `CATEGORIES`, `LawSituations.tsx` |
| 7: results in three levels (summary, action cards, legal accordions), expand and collapse all, action sidebar on wide screens, actions first on phones | `LawSituations.tsx`, `Disclosure.tsx` |
| 8: searchable library and FAQ accordions | `LawActs.tsx` (sections as accordions), `LawFaq.tsx` (search, count, empty state) |
| 9: vertical timeline with the coral thread | `LawCourt.tsx` |
| 10: categorised support directory | `law.ts` `DIRECTORY`, `LawWho.tsx` |
| 11 to 16: Guardian Orb launcher, motion states, chat panel, consent, quick exit | `GuardianOrb.tsx`, `LawMateDock.tsx`, `LawMate.tsx` (`LawMateChat`), `LawMateContext.tsx`, `lawmate.ts` |
| 18 and 19: WCAG 2.2 AA, performance | throughout; checked in progress.md |
| 17: application-wide refinement (P2) | not done (see progress.md, limitations) |

## Order (spec 20)
1. P0: legal accordions, categorised selector, floating Law-Mate, consent and quick-exit tests.
2. P1: orb motion, navigation, phone and Bangla polish.
3. P2: only the filters that already existed are kept. No extra graphics beyond the landing art and the orb.

## Tests
- `law.test.tsx` is updated for the new navigation. It keeps every original assertion on content and routing.
- The new `guided.test.tsx` has 12 tests:
  - mappings and routing equal to the old ones;
  - deep links and history;
  - suggestions never send;
  - one request per rapid click;
  - honest errors and retry;
  - the `available:false` fallback;
  - quick exit wipes the chat and drops late answers;
  - nothing is written to storage.
