# DeepTrace "The Quiet Dawn": frontend, graphics and motion redesign: plan

## Context
The user's master brief `F:\DeepTrace\prompt (1).md` asks for a national-stage redesign of DeepTrace's whole
frontend. It sets a navy and coral palette (away from today's green), six gradients, an original SVG motif library
(Coral Thread, Sanctuary Layers, Trace Fragments, Horizon), Manrope, Inter, Noto Serif Bengali, Hind Siliguri and
IBM Plex Mono type, and a dual atmosphere: a light "Sanctuary", plus a navy "Observatory" for technical canvases.
It also specifies signature motion tied to real state, and redesigned landing, hub, vault and seal, signals, map,
monitoring, legal, hand-over and pack screens.

All functionality, contracts, privacy guarantees and evidence integrity are kept. `main` is at 2384d87 (all of
Phase 5, plus CP-11 to CP-13, "Change my answers" and the pitch brief).

**Audit results that shape this plan:**
- **The colours are centralised.** Every module uses semantic Tailwind names (`primary`, `paper`, `ink`, `accent`…)
  that map to CSS variables in `core/theme/tokens.css` and `tailwind.config.ts`, and lint bans hex in modules.
  Remapping these tokens recolours all 43 routes at once; module edits are then only for the signature pieces.
- **The motion base is in place.** `core/theme/motion.ts` already uses the brief's easing (0.22, 1, 0.36, 1) and has a
  reduced-motion twin for every variant.
- **The logo exists.** CP-11 added `public/icons/logo-mark.png` (96×96: navy shield, profile, coral curve and
  squares) and `deeptrace.png` (64×64). The wordmark is the text "DeepTrace" beside the mark (`home/components/SiteNav.tsx`
  `Wordmark`). The full-size team `logo.png` is not in the repo.
- **Real states exist for the signature motion:**
  - Seal is `pick → checking → ready (hashes prepared) → sealed (encrypted and stored) → receipt sending/received/failed`
    (`seal/pages/SealPage.tsx`).
  - The map's edges are `observed_forward | matching_copy | survivor_reported`, and it already has a legend and a list
    alternative.
  - The hand-over is `sent → acknowledged (Simulated)`.
- **e2e is role-, text- and `data-section`-based** (one CSS assertion: pictures are blurred). Keeping i18n keys,
  roles and section ids keeps the 26 specs valid. New copy gets new keys.
- **Contrast** (computed): Dawn Coral #D46B73 is 2.6 to 3.4:1 on light surfaces and Quiet Iris #777FAE 3.0 to 3.9:1,
  so both fail as text. White on coral is 3.4:1. The text twins are **Coral Deep #A8434E** (4.5 to 5.9:1) and **Iris
  Deep #4F5788** (5.3 to 6.9:1). Deep Ink, Slate, Harbor and Indigo pass everywhere. On the Observatory navy,
  periwinkle #A9B4E0 is 8.5:1 and coral 5.1:1.

## Decisions this plan takes (change any of them before approving)
1. **Where: a separate branch `redesign/quiet-dawn` from `main`, pushed for review, never merged by me.**
   - **Why:** the brief's own rule is "respect ownership; flag conflicts before editing restricted files". This
     redesign must edit frozen files (`core/**`, `tailwind.config.ts`, `apps/web/package.json`, `index.html` untouched)
     and modules owned by Taeen (entry, signals, registry, pack, core), Raisa (legal, threat, ladder, privacy) and
     Salwa (home, monitor, demo, dashboard), not only yours (seal, spread, partner).
   - **Effect on checks:** `npm run own` cannot pass on a non-slice branch; I run its parts directly (below).
   - **Pitch safety:** the pitch build (`demo-final`, Sunday 18:00 freeze) stays untouched. Taeen decides when or
     whether this lands, and the PR description says which owner's files changed.
2. **The `/app` disguise stays** (spec 6.5, FR-1.1, CP-11, CP-12, bug #41).
   - The logo, the logo reveal and the name appear only on `/`, `/help`, `/partner`, `/dashboard` and `/demo`.
   - Inside `/app` after the PIN: the full new palette, motifs and motion, but no mark and no brand name.
   - Before the PIN (the Notes screens): unchanged and plain.
   - The installed PWA keeps the "Notes" icon. The brief's "app icon" is made from the mark for the public tab only.
3. **Fonts:** add `@fontsource/manrope` (600, 700, 800) and `@fontsource/ibm-plex-mono` (400, 500). These are local
   files, precached by the PWA, so the app still works offline. It is a dependency change on a frozen
   package.json, so it is listed for Taeen in the PR.
4. **Mobile navigation stays the hub plus the stage bar, with no bottom nav.** Every screen already pins its one
   primary action in `BottomActionBar` (spec 6.3 rule 2), and two stacked bars crowd 320 to 360 px and QuickExit.
   The laptop sidebar becomes collapsible, with a coral active indicator.
5. **Logo:** the mark (`logo-mark.png`) on a light backing, up to 96 px. **I need the team's full-size `logo.png`
   (or SVG)** for a crisp large hero lockup. Until it arrives, the hero uses the motifs and the mark at 96 px or
   less; nothing is invented and nothing is recoloured.

## Architecture: what goes where
- **`core/theme/tokens.css`:** the 12 brand tokens; the existing semantic names remapped:
  - `paper` → Morning Light, `surface` → Cloud, `ink` → Deep Ink, `muted` → Slate;
  - `primary` → Midnight Harbor with `primary-hover` and `primary-soft` (Porcelain);
  - `night` → the Observatory navy #0C1935, `accent` → Dawn Coral (decoration only), `accent-ink` → Coral Deep.
  - The CP-12 warm names re-pointed: `peach` → Peach Veil, `mint` → Porcelain, `sun` → Soft Lilac, `coral` → Dawn Coral.
  - New: `iris`, `iris-ink`, `lilac`, `porcelain`, `indigo`, `silver`, and semantic `success`, `warning`, `danger` and
    `info`, each with a background and a text pair that pass AA.
  - The six gradients exactly as in the brief (`--gradient-first-light` … `--gradient-blue-hour`), and
    `--ease-dawn`, with duration tokens of 180 / 280 / 900 / 1800 ms.
  - Bangla rules kept (no letter-spacing, italics or caps; leading 1.7).
- **`tailwind.config.ts`:**
  - the new colours, plus `bg-first-light` and the other gradients as background images;
  - radii 16, 20 and 24 px;
  - navy-tinted shadows (today they are green-tinted);
  - `font-display` (Manrope / Noto Serif Bengali), `font-ui` (Inter / Hind Siliguri), `font-mono` (IBM Plex Mono);
  - the type scale from the brief.
- **`core/theme/fonts.ts`:** add Manrope and Plex Mono, and drop Source Serif 4 from display (the package stays, unused,
  for Taeen to remove).
- **`core/theme/motion.ts`:** new variants, each with a reduced-motion twin:
  - `fragmentsAlign`, `threadFlow`, `sanctuaryLayer(i)`, `constellation(i)`, `planesAlign`, `connection`, `horizon`,
    `traceLoader`, `logoReveal`.
  - A `useInViewPause()` hook pauses offscreen loops (IntersectionObserver); `visibilitychange` pauses hidden tabs.
- **New `core/graphics/`:** an original, local, `aria-hidden` SVG library in React components.
  - `CoralThread`, `SanctuaryLayers`, `TraceFragments`, `Horizon`, `MeshBackdrop` (radial light sources per gradient,
    with optional CSS grain), `JamdaniLattice`, `KanthaStitch` (border detail), `TraceLoader` (3 to 4 fragments) and
    `BrandMark` (the existing PNG on a light disc or tile; public shells only).
  - No raster art, no faces, no stock security imagery.
- **`core/ui/*`:**
  - restyled: Button (Harbor primary; coral never a fill under text), Card (tones `sanctuary | clarity | embrace |
    observatory`; text surfaces stay opaque), PageHeader (optional motif slot), StatusBadge (semantic tokens plus an
    icon, never colour alone), Stepper, Skeleton (TraceLoader variant), EmptyState (Horizon motif), Dialog, Sheet,
    Toggle, Accordion and the focus ring (Harbor, 3 px).
  - New: `Timeline` (for custody, monitoring and the ladder) and `Tooltip`, built only from what is already installed
    (Radix packages present: dialog, switch, tabs, accordion; the tooltip is CSS plus focus, no new Radix package).
- **`core/shells/*`:**
  - AppShell: the CP-12 mint and peach drifting wash becomes a First Light `MeshBackdrop`, unlocked only, paused offscreen.
  - AppNav: Twilight Indigo depth, collapsible, coral active rule.
  - Journey stage bar and the WhyPanel on Embrace; Guide.
  - PublicShell, PartnerShell (Midnight Sanctuary) and PrintShell (stays plain black on white).
- **`core/i18n/core.{bn,en}.json` and each module's `i18n/{bn,en}.json`:** every new visible string and label is
  added in both languages.

## Workstreams (in the brief's order; one commit or more each, verified before the next)
1. **Foundation:** tokens, Tailwind, fonts, motion, and `core/graphics`. Gallery (`/__gallery`) shows every motif and
   primitive in both languages for checking.
2. **Shared components and navigation:** `core/ui` and `core/shells` as above.
3. **Landing (`home`):**
   - **Hero:** an editorial split, 45% text and 55% art on desktop, stacked on phones with the call to action first.
     - Art: a First Light mesh with Sanctuary Layers, the Coral Thread, suspended Trace Fragments and the mark.
     - Copy: "Your story. Your evidence. Your choice." / «আপনার কথা। আপনার প্রমাণ। আপনার সিদ্ধান্ত।», the supporting line,
       and the call to action "Enter your private space" leading to `/app`.
   - **Other sections:** they keep their `data-section` ids and order and are restyled (belief band on Embrace, the
     how-it-works illustrations, the footer).
   - **Content honesty:** the numbers band keeps only the proposal's cited figures with their [n] references. No
     testimonials, no endorsements.
   - **Reveals** never hide content (they start visible with reduced motion; CP-12's axe fix kept).
4. **Hub (`entry` HomePage, after the PIN):**
   - A navy (Blue Hour) welcome panel: "One step at a time" / "Explore your options whenever you are ready", with an
     abstract ribbon and layers and no brand.
   - Bento cards in Porcelain, Lilac and Peach for: seal and evidence, signals, spread, monitor, plan and law, pack,
     hand-over and services, threat, ladder, privacy.
   - Kept: the case code, next step, stage strip, Lock now, Delete everything, the control question and "Change my
     answers". No new statistics, scores or previews.
5. **Vault and seal (`seal`, yours), and analysis (`signals`):**
   - **Seal:** a Digital Clarity backdrop. **Sanctuary Formation:** each layer forms only on its real transition:
     reading (`checking`), fingerprint (`ready`), encrypted and stored (`sealed`), time receipt (`receipt received`).
     A failed receipt leaves that layer open with the retry; nothing animates success before it is real.
   - **Evidence list:** thumbnails stay hidden unless the on-device check called the picture safe, then they are
     revealed by choice (today's spec rule, kept).
   - **Evidence detail:** readable dates, hashes in Plex Mono in an expandable "Technical details" section, and the
     custody log on the new Timeline.
   - **Signals:** a light workspace with an Observatory panel. Fine grid; a scanning line runs only while the real
     analysis runs; the planes align when the real result arrives. The result text, the limits and "not a verdict"
     are kept. No heatmap and no score (none exists).
6. **Map and monitoring:**
   - **Map (`spread`, yours), the Constellation:** an Observatory canvas restyle of the existing `@xyflow/react` map.
     - The sealed item becomes the protected centre node, the posts rounded fragment nodes, the links thin curved edges.
     - Existing nodes and edges are revealed in first-seen order (`edgeDraw`).
     - The legend states each line's meaning in words: seen forwarded (`observed_forward`), matched by fingerprint
       (`matching_copy`), reported by you (`survivor_reported`). Mock Telegram data carries the Simulated badge.
     - Zoom, pan, select, details and the list alternative are kept. No live tracking or uploader claims.
   - **Monitoring (`monitor`):** a calm Timeline showing the real mode, the watch window, the last check, potential
     matches (Simulated) and reviewed items. A soft signal moves only to a real alert. No radar, no flashing.
7. **Legal, hand-over and pack:**
   - **Legal (`legal`):** Embrace backdrop with layered pages. Plan steps and law cards in readable expandable
     sections; the content, routes and [n] references unchanged; "information, not legal advice" kept or stated.
     `threat`, `ladder` and `privacy` get the same treatment.
   - **Hand-over (`partner`, yours):** lavender with restrained coral; "who receives what and what NOT" stays first;
     consent switch off by default.
     - **The Connection:** two ribbons stay apart and join only when the server confirms the send (and again on the
       real acknowledgement). Withdraw separates them.
     - Partner inbox on Midnight Sanctuary, with the brand.
   - **Pack (`pack`):** records assemble into a document preview (Fragments into Clarity) on the selection screen,
     showing the real inventory, times and hashes. The print view stays plain for paper, with no gradients. A warning
     before printing or exporting.
8. **Motion pass and reduced motion:**
   - every contextual animation plays once, on a real state change;
   - loops are subtle, pausable, paused offscreen and off with reduced motion;
   - QuickExit and the emergency actions are never delayed; nothing blocks input.
9. **Localisation, responsiveness and accessibility:** both languages at 320, 360, 390, 768, 1024, 1440 and 1920 px;
   no clipped Bangla and no horizontal scroll; 44 px targets; focus visible; axe clean.
10. **Integration and privacy verification**, then **polish** and before/after screenshots.
11. **Docs:**
    - `docs/work/redesign-quiet-dawn/{plan,decisions,progress}.md` and `img/` (before and after at 390 and 1440, both
      languages);
    - an updated `deeptrace-ui` skill (its palette, fonts and motion sections), so later work follows the new system;
    - the PR body with a changed-file list per owner.

## Honesty and privacy rules applied throughout
- Every indicator reads real state (stage, receipt, ack, alert). The Simulated badge stays on every mock.
- Decorative code never reads or writes evidence bytes, hashes or records. The motifs are pure SVG and CSS.
- No new network requests: fonts and graphics are bundled; no CDN, analytics or remote assets. `zero-image.spec.ts`
  and `assertOnlyLocalhost` must stay green.
- No invented law, statistic, organisation, number, finding, heatmap or score. No "real" or "fake", "victim" or
  "dangerous".

## Verification (each workstream, then all of it)
- `npx tsc -b`, `npx eslint src` (the jsx-no-literals and no-hex rules must pass), and `npx vitest run src`.
- `node scripts/py.mjs -m pytest -q apps/api/tests` (the backend is untouched; confirms the contracts).
- Every e2e spec at both viewports (`npx playwright test`). Any failure is checked against a clean `main` first.
  `zero-image.spec.ts`, `safety.spec.ts` (blur, nothing on by default, Skip) and `responsive.spec.ts` (overflow and
  axe) are the gates.
- **Visual pass with my own Playwright script (scratch dir):** every route at 320 / 390 / 1024 / 1440 px × bn and en,
  with and without `prefers-reduced-motion`. Screenshots are inspected; console errors and overflow are reported.
- `npm run demo` with the network off after one visit: `/`, `/app` and a seal still work, with no new requests (the
  Network list stays localhost only).
- Contrast is checked by script for every text and background token pair used.
- Reported honestly: anything not tested, blocked (the full-size logo) or out of scope is listed as such.

## Risks
- **Size:** about 9,000 lines of UI across 15 modules. Committed per workstream, so the branch is usable and
  reviewable at every point.
- **The CP-12 warm look is Taeen's recent work.** This replaces its colours but keeps its structure (Journey bar,
  WhyPanel, Next step card, word reveal), so it extends rather than discards.
- **Cold Vite reload and seal timing in e2e:** the existing warm-up patterns are kept. Heavier pages must not slow
  `p0-taeen` "every route renders", which has little time to spare (#43).
- **Fonts:** 2 new packages, about 100 KB of WOFF2 for the weights used, which raises the precache size.
