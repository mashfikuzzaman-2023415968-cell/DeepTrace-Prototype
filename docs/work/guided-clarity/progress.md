# Guided Clarity: progress, verification and deliverables (13 Dec 2026)

Status: implemented and verified locally. **Not committed, not pushed, no PR.** Only Taeen merges.

## 1. Modified and new files (all under `apps/web/src/modules/home/`)
**Modified (10)**
- `components/LawActs.tsx`: each section is an accordion, with expand and collapse all per act. Sections open
  while searching, and a "Read it in the laws" link opens its act and section.
- `components/LawFaq.tsx`: search, a count, accordions and an empty state.
- `components/LawHub.tsx`: the new landing, the trust strip with its sources and updates panel, four
  destinations, hash routes, the bottom call-to-action band.
- `components/LawMate.tsx`: now `LawMateChat`, the conversation inside the floating panel.
- `components/Section.tsx`: additive props (eyebrow, art, backdrop, after); `overflow-clip`.
- `i18n/en.json`, `i18n/bn.json`: `law.gc.*` added only. No existing key changed or removed.
- `law.test.tsx`: follows the new navigation; every original assertion kept.
- `law.ts`: `CATEGORIES`, `sectionsFor`, `DIRECTORY`, `VIEWS` and `DESTINATIONS` appended.
- `pages/IndexPage.tsx`: wraps the page in `LawMateProvider` and renders `LawMateDock`.

**New (11)**
- `components/Disclosure.tsx`: the accessible accordion card, plus `ExpandAll`.
- `components/GuardianOrb.tsx`: the reusable SVG orb, with its states: rest, thinking, error, glow, emerge and
  hover.
- `components/LawCompassArt.tsx`: the reusable layered-document and compass SVG.
- `components/LawCourt.tsx`: the complaint-to-verdict timeline.
- `components/LawMateContext.tsx`: one Law-Mate state for the page. It holds the request generation guard and
  the quick-exit wipe.
- `components/LawMateDock.tsx`: the launcher, corner placement, idle float, the side panel and the phone sheet.
- `components/LawSituations.tsx`: categories, then situations, then the three-level result.
- `components/LawWho.tsx`: the categorised support directory.
- `guided.test.tsx`: 12 tests.
- `lawmate.ts`: helpers moved unchanged from the old `LawMate.tsx` (local search, passage view).
- `sets.ts`: `toggleIn`.

**Follow-up (13 Dec): the orb on every public section**
- `components/LawMateDock.tsx`: the "law section in view" condition was removed.
- `pages/HelpPage.tsx`: wrapped in `LawMateProvider`, with `LawMateDock` added.
- **Checks:** tsc and eslint clean; home tests 32 of 32 passed.
- **Browser, en and bn at 390 and 1440 px:**
  - **Homepage:** the orb shows at the top, at How it works, at the FAQ and at the footer.
  - **`/help`:**
    - The orb never overlaps a control.
    - It hides on phones while helpline buttons fill both corners, and shows from the first-hour steps down.
    - An answer arrives.
    - No overflow and no off-site requests.

**Follow-up (13 Dec): the orb inside the app, after the PIN**
- `core/shells/Shells.tsx` (frozen core, approved by the person; needs Taeen's review): mounts the home module's
  `api.AppCompanion` after the PIN.
- `module.ts`: `api: { AppCompanion }`, lazy-loaded.
- New `components/AppCompanion.tsx`.
- `GuardianOrb.tsx`: the `plain` prop.
- `LawMateDock.tsx`: `inApp`, the lift above the bottom bar, sidebar avoidance, a re-check on page changes.
- `LawMateContext.tsx` and `LawMate.tsx`: the app wording.
- `i18n`: `law.gc.app.*`.
- `guided.test.tsx`: 2 more tests.
- **Checks:** tsc and eslint clean; the full unit suite passed, 47 files and 387 of 387 tests.
- **Browser, en and bn at 390 and 1440 px, demo case S1:**
  - **Hidden:** on the Notes screen before the PIN, and on `/app/assist`.
  - **Shown:** on home, seal, evidence, plan, law, services, spread, threat, monitor, pack, handover, ladder and
    privacy.
  - **Logo:** none.
  - **Request body:** `text, lang, llm, history`, with `llm=false`.
  - **Wording:** the app wording shows.
  - **Lock:** sends the person to `/app/unlock`, and the orb goes. After unlocking, the chat is empty.
  - **The panel's Exit:** leaves the app.
  - **Requests:** none off-site before Exit.
  - **On phones:** it sits above the action bar on evidence, spread, threat and pack, and no action-bar button is
    covered. Ordinary content buttons still scroll under its corner.
  - **On laptops:** no overlap on any app screen.

**Docs:** `docs/work/guided-clarity/{plan,decisions,progress}.md`. The screenshots (54 PNG) and the two orb
recordings are not committed: they stay on the author's laptop (`F:\DeepTrace\guided-clarity-media`), as the person asked.

**Reusable SVG assets** (React components, CSS variables only, `aria-hidden`):
- `GuardianOrb.tsx`;
- `LawCompassArt.tsx`.

## 2. Backend and contracts
- **No backend file changed:** `git diff` lists 0 files under `apps/api`, `shared`, `scripts` and
  `apps/web/src/core`.
- **No API contract changed:** the request and response shapes of `/api/assist/info` and `/api/assist/law` are
  used as before.
- No dependency was added, and `package.json` and the lockfile are untouched.

## 3. Regression results (run on 13 Dec 2026)
| Check | Before (origin/main) | After |
|---|---|---|
| `npx tsc -b` | clean | clean |
| `npx eslint src` | clean | clean |
| `npx vitest run src` | 46 files, 373 of 373 passed | 47 files, 385 of 385 passed |
| `npx vitest run src/modules/home`, after the last i18n cleanup | — | 4 files, 32 of 32 passed |
| `npx vite build` (to a scratch folder) | — | built; PWA precache 224 entries |
| `npx playwright test` (the repo's e2e, both projects, against the isolated servers :5180 and :8100) | — | full run: 185 passed, 9 failed, 6 skipped. Re-run of the failing files with one worker: 33 passed, 1 failed, 4 skipped (details below) |

**About the e2e failures**
- **axe `aria-valid-attr-value`** on the category cards (`aria-controls` pointed at a panel not yet rendered):
  mine, now fixed. The cards point at the options panel only while it exists. The axe specs pass on the re-run.
- **`demo.spec` (beat 7, mobile) and `p1-sara.spec` (seal receipt, `?source=threat`):**
  - they failed only in the full run, with two workers loading the seal model at once;
  - on the one-worker re-run they pass;
  - they do not go near the orb (`/demo` has no orb).
- **`responsive.spec`, every route in English at 360 px: horizontal scroll of 361 to 362 px.** This exists on
  main, and is not caused by this branch.
  - **Where:** every `/app` route, including the intake screens before the PIN (`/app/start`, `/app/age`,
    `/app/pin`), where nothing from this branch renders.
  - **Cause:** the core app header row (language switch, Emergency, Exit) is 1 to 2 px too wide in English.
  - **Not changed here:** this branch does not change that header or its strings, and Bangla passes. It should
    be fixed in core, by Taeen.
- The suite was run against :5180 and :8100 through a scratch config, because :5173 and :8000 are used by
  another checkout on this laptop. No spec hardcodes those ports.

## 4. Visual and interaction check
**Method:** my own Playwright script, against an isolated API on :8100 and Vite on :5180, using the real local
Law-Mate (search mode; no LLM key configured).
- **Coverage:** en and bn, at 390, 768 and 1440 px.
- **Screens:** landing, categories, result, opened legal section, laws, questions, timeline, support, the orb,
  the open panel and an answer.

**Results:**
- **Horizontal overflow:** none, on any screen, at any size, in either language.
- **Off-site requests before quick exit:** none. The only off-site requests (google.com, gstatic.com) come after
  quick exit sends the page to Google, by design. The console errors recorded (429 and `requestStorageAccess`)
  come from that Google page.
- **At en and bn, 390 and 1440 px:**
  - the launcher is visible;
  - an answer returns the passages `sit-threat`, `kb-threat-to-share` and `faq-threat`;
  - after Minimise, focus returns to the launcher;
  - the chat is still there on reopen;
  - Escape closes the panel;
  - quick exit with a request still pending leaves the page.
- **Reduced motion:** the launcher has no transform after 4.5 s idle, so there is no float.

**Fixed during the screenshot review:**
- the trust chips wrapped badly;
- the panel header's decoration crossed its buttons;
- an empty thread scrolled past the welcome text;
- on phones, the situation options appeared out of view after a category was picked.

**Recording** (full motion; Playwright video, 1440 px en and 390 px bn): the orb emerges, floats, reacts to
hover, opens, a question is asked (processing, then the ready glow), minimise, reopen, Escape.
- Files (local only, not committed): `orb-en-1440.webm`, `orb-bn-390.webm`.
- Still frames were checked by playing each video back in a browser.

**Screenshots** (local only, not committed):
- Before (origin/main): `before-{en,bn}-{390,768,1440}-landing.png`.
- After: `after-{en,bn}-{390,1440}-{landing,category,result,result-open,laws,faq,court,support,orb,mate-open,mate-answer}.png`
  and `after-{en,bn}-768-{landing,result}.png`.

## 5. Accessibility and privacy checklist
| Item | State | How it was checked |
|---|---|---|
| Accordion headers are buttons with `aria-expanded` and `aria-controls` | yes | code, tests |
| Orb launcher: labelled button, `aria-expanded`, `aria-controls` | yes | code, tests |
| Panel: a dialog labelled by its heading and described by its tagline. Wide screens: not modal, Escape closes. Phones: Radix modal sheet | yes | code, browser |
| Focus moves into the panel on phones and returns to the launcher on close | yes | browser script |
| Answers announced (`aria-live`); typing dots have `role=status` | yes | code |
| 44 px targets on new controls | yes | code (`h-11` / `min-h-11` classes, including the accordion buttons). Not measured in the browser. |
| `prefers-reduced-motion`: no float, no slide, no draw-in, no pulse | yes | browser (transform none), code |
| Bangla: no letter-spacing, italics or caps; long labels wrap | yes | screenshots |
| Contrast: text uses the existing AA token pairs, and coral is never text | yes | code. No new contrast measurement. |
| The AI switch is off by default; the switch text names Claude; it shows only if the server offers an LLM | yes | tests (request carries `llm:false`). Live switch not seen: no API key here. |
| Suggested questions only fill the box and never send | yes | test |
| Quick exit closes the panel at once, wipes the chat, resets consent, and a late answer never reopens or refills it | yes | test, browser |
| No storage writes (localStorage and sessionStorage) while chatting | yes | test |
| No auto-open, no sound, no new network destination | yes | code, browser request log |
| The emergency line (999) shows in the panel; 16699 and the plan stay on the page | yes | screenshots |
| The disclaimer stays visible (hero pill, panel tagline, bottom band) | yes | screenshots |
| axe (the repo's `responsive.spec`) on each module's main screen, en and bn | passes after the `aria-controls` fix | e2e re-run |

## 6. Remaining limitations
- **The live AI answer was not seen.** The local server has no Anthropic key, so the consent switch and an LLM
  answer were not seen in a browser. Unit tests cover the switch logic.
- **The in-app Law-Mate (`/app/assist`) is unchanged.** The orb is only on the public page, so the `/app`
  disguise stays intact.
- **Spec 17 (application-wide refinement, P2) was not done.**
- **Not done:** a test on a low-end phone. The repo's e2e suite, including its axe checks, was run (above).
- **Placement:** the orb avoids calls, submit buttons, switches, inputs and `data-orb-avoid` areas. Ordinary
  content scrolls under it.
- **Tablets** get the side panel, not a separate drawer (decisions.md).
- **The trust strip** keeps the existing line "A partner lawyer checks every line"; it is flagged for the team.
- **Screenshots and recordings** are kept out of the repo (about 27 MB). They can be shared separately.
