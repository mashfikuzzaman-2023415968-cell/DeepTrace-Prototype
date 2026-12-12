# Quiet Dawn redesign: progress

Branch `redesign/quiet-dawn`, from `main` at 2384d87. For Taeen to review and decide; not merged by Sara or Claude.
Plan: [plan.md](plan.md). Deviations: [decisions.md](decisions.md).

## What changed, by workstream (one commit or more each)
1. **Foundation:**
   - palette tokens and the six gradients (`core/theme/tokens.css`);
   - Tailwind colours, radii, navy shadows, `ease-dawn`; opacity modifiers now work on every colour;
   - Manrope and IBM Plex Mono, local;
   - `core/graphics`, an original SVG motif library: Coral Thread, Sanctuary Layers, Trace Fragments, Horizon,
     Layered Pages, Jamdani lattice, Kantha stitch, mesh backdrop, Trace Loader, analysis planes, Connection
     ribbons, brand mark;
   - `useLoop()` pauses loops offscreen, in hidden tabs and with reduced motion.
2. **Shared components:**
   - Card tones (clarity, embrace, sanctuary, observatory); status badges on AA pairs;
   - PageHeader art slot; EmptyState with the Horizon;
   - new `Timeline` and `Tooltip`;
   - laptop sidebar on Twilight Indigo, collapsible, coral active rule, no brand;
   - First Light mesh behind the unlocked app; Blue Hour next-step card; Embrace why-panel; guide art.
3. **Landing:**
   - editorial split hero, "Your story. Your evidence. Your choice.", with the motto as its eyebrow and "Enter your
     private space";
   - original composition (Sanctuary Layers around the mark, Coral Thread, Trace Fragments on First Light);
   - Coral Thread section marks; Jamdani on the numbers band;
   - Bangla heading leading; nav links on one line.
4. **Hub:**
   - Blue Hour welcome ("Your case / One step at a time"); case code in Plex Mono;
   - Embrace belief card; Coral Thread progress bar;
   - bento tool cards by stage (Clarity, Sanctuary, Embrace).
5. **Seal and signals:**
   - Sanctuary Formation from real seal stages;
   - Trace Loader during the on-device check;
   - fingerprints on Clarity; custody on the Timeline;
   - signals headline on an Observatory panel whose planes scan only while the check runs.
6. **Map and monitoring:**
   - the map as the Constellation (Midnight canvas, grid, edges in first-seen order, a legend drawn on navy);
   - monitoring on a calm Timeline with a still eye, no radar.
7. **Legal, hand-over, pack, partner:**
   - Layered Pages beside the law, plan and pack titles (assembling once on the pack);
   - a warning before printing or saving the pack;
   - hand-over cards with the Connection ribbons, driven by real states;
   - partner shell with a Jamdani lattice and the team mark.

## Checks
| Check | Result |
|---|---|
| `npx tsc -b` | passes |
| `npx eslint src` (jsx-no-literals, no hex) | passes, 0 problems |
| Contrast of every text and background token pair used | all at least 4.5:1 (script in decisions D6; secondary text on Blue Hour moved to white 80 to 85 % after the check) |
| `npx vitest run src` | 316 of 316 pass (38 files). Under load, the two store seed tests can time out; they pass alone, as on `main`. |
| `pytest apps/api/tests` (backend untouched) | all 136 pass |
| Playwright, all specs, both viewports | Last full run: 173 passed, 6 skipped (as on `main`), 1 failed. The failure was `p2-raisa` "checklist progress survives a reload" (mobile), which then passed 4 times out of 4 alone. The first full run had found 17 failures; the real ones were fixed (below) and the rest were timing: the dev server reloaded under edits made during the run. A rerun of every failed spec: 38 passed, 2 skipped. |
| Production build (`vite build`) | passes; Manrope and Plex Mono are bundled and listed in the service worker's precache; no CDN or remote-font URL in the output |
| Visual pass (own script, 390 and 1440, bn and en) | no horizontal overflow and no console error on any captured route |

## Regressions the end-to-end run caught, and their fixes
- **Hub h1:** `p1-taeen` expects "Your case" in it. The h1 now reads "Your case / One step at a time".
- **The team mark was an `<img>`:** the partner and pack pages promise no image element at all (`p3-sara`, `scenario-s6`, `zero-image`). `BrandMark` now draws the mark as a CSS background.
- **axe colour contrast on the Next step card:** the Blue Hour gradient had no solid base colour, so axe measured white text against the page. It now sits on `bg-primary`, and its small label is white at 80 %.

## Screenshots
`img/`: before (main 2384d87) and after, at 390 and 1440 px, in en and bn, for `/`, the hub, seal, evidence detail, map, hand-over and plan (the first screen of each, as JPEG).

## Not done
- A bottom nav (D22). The team logo (D20) and the "How it works" screenshots (D21) are done.
- The `npm run demo` offline walk (network off after one visit) and screenshots at 320, 768, 1024 and 1920 px were not run on this branch.
- No real phone was used.
