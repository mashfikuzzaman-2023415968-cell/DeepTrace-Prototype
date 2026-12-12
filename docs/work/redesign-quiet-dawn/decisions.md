# Quiet Dawn redesign: decisions and deviations

One line each, with the reason. "Brief" means `prompt (1).md` ("The Quiet Dawn"); "spec" means `DEEPTRACE_BUILD_SPEC.md`.

## Where and who
- **D1. Separate branch `redesign/quiet-dawn`, never merged by Sara or Claude.** The redesign touches frozen files (`core/**`, `tailwind.config.ts`, `apps/web/package.json`, the lockfile) and modules owned by Taeen, Raisa and Salwa. Only Taeen merges, and the pitch build (`demo-final`) is untouched. `npm run own` cannot pass on a non-slice branch, so its parts were run directly.
- **D2. Two new dependencies:** `@fontsource/manrope` 5.3.2 (600, 700, 800) and `@fontsource/ibm-plex-mono` 5.3.2 (400, 500), Latin subsets only. They are local files precached by the PWA, so there is still no remote font. `@fontsource/source-serif-4` stays installed but unused, for Taeen to remove.

## The disguise (spec 6.5) wins over the brief
- **D3. No logo and no brand name inside `/app`.** The brief asks for the logo and its reveal across the product, but `/app` is disguised as "Notes" (spec 6.5, FR-1.1, CP-11, bug #41). The mark appears only on `/`, `/help`, `/partner`, `/dashboard` and `/demo`. Inside `/app` the welcome art is abstract (Sanctuary Layers and the Coral Thread).
- **D4. The installed PWA keeps the "Notes" icon and name.** The brief's "app icon from the mark" would undo the disguise.
- **D5. The PIN and Notes screens before unlock keep their plain look.** Only the unlocked app gets the mesh backdrop.

## Colour and type
- **D6. Coral and Iris are never text on light surfaces.** Dawn Coral `#D46B73` is 2.6 to 3.4:1 and Quiet Iris `#777FAE` 3.0 to 3.9:1 there. Text uses Coral Deep `#9E3B47` (`accent-ink`, 5.1:1 or more) and Iris Deep `#4F5788` (`iris-ink`, 5.3:1 or more). White on coral (3.4:1) and ink on coral (4.1:1) are banned for text, so coral is never a button fill.
- **D7. Semantic names kept, values remapped.** Modules use `primary`, `paper`, `ink`, `accent` and so on, so remapping `core/theme/tokens.css` recoloured all 43 routes without editing them. The CP-12 warm names were re-pointed: `mint` → Porcelain, `sun` → Soft Lilac, `peach` → Peach Veil.
- **D8. Tailwind colours take opacity modifiers.** Each colour is `color-mix(in srgb, var(--x) calc(<alpha-value> * 100%), transparent)`. Before this, `bg-surface/80` compiled to nothing. No class on `main` used a modifier, so nothing existing changes.
- **D9. Bangla headings get line-height 1.3 or more.** Tight Latin display leading clipped conjuncts and vowel signs. The existing Bangla rules (no letter-spacing, italics or caps) are unchanged.
- **D10. The map's edges are periwinkle, coral and silver on navy.** Each is at least 3:1 on the Observatory canvas. The legend draws its samples on a small navy swatch so they match the map. Line style plus words still carry the meaning.

## Motion tied to real state
- **D11. Sanctuary Formation reads the seal screen's real stages.** 0 layers while checking; 2 when the on-device check is done (read, fingerprint); 3 when stored encrypted; 4 when the server's receipt is on the item. A failed receipt leaves layer 4 open with the retry. No timer drives it.
- **D12. Signals: the scan line runs only during the real analysis; "done" draws one quiet line, never a tick.** A tick would read as a verdict (spec 8.2, FR-4).
- **D13. The Connection: joined only while a server-confirmed hand-over waits or after the partner's real acknowledgement.** The meeting diamond appears only on the acknowledgement. Withdrawn, expired or not usable leaves the ribbons apart. Decorative ribbons were tried in the form header and removed: at that size they read as stray marks.
- **D14. The map has no "sealed item" centre node.** The brief imagines one, but the map's data model has posts and pages only (`DistNode`), and adding a node would invent structure. The earliest-seen post carries the coral ring instead.
- **D15. Monitoring has no "last check" entry.** `MonitoringSettings` has no such time, and inventing one would be a false indicator. The Timeline shows the watch window, potential matches and reviewed items.
- **D16. Static icons stay.** The brief's "no radar" rules out a sweeping radar animation. The monitor module's chosen Radar icon in the nav and hub is a still glyph and is Salwa's choice. Only the active-watch card switched to a still eye.

## Content honesty
- **D17. Hero copy:** "Your story. Your evidence. Your choice." becomes the h1 (brief 9). The motto "Seal it. Prove it. Get help." moves to its eyebrow; `nav.start` reads "Enter your private space". Every figure keeps its [n] source; no testimonial or endorsement was added.
- **D18. The pack's print page now warns before printing or saving** (brief 16): a printed or saved copy can be read by anyone who finds it. Screen only (`print:hidden`).
- **D19. Fingerprints stay open on the evidence page, not behind "Technical details".** `p3-taeen.spec.ts` asserts SHA-256 is visible, and the jury demo shows it. They are in Plex Mono on a Clarity card.

## Not done (out of scope or blocked)
- **D20. The team logo, from the team's own PNGs (12 Dec).** The team supplied `logo_white_bg.png` and `logo_black_bg.png`. I removed the white background by colour unmixing against the logo's own two colours (navy ≈ #0E3567, coral ≈ #D66E6E), so edges keep their antialiasing, with nothing redrawn or recoloured. `public/icons/logo-mark.png` is now the shield at 256 px (transparent) and `deeptrace.png` the 64 px tab icon. The hero shows the mark at 136 px with no backing (a transparent PNG on a light surface). On dark surfaces (partner header) it keeps its light tile: navy on navy has no contrast. The stacked lockup (shield above the wordmark) is too small to read at nav size, and the footer and partner shell are dark, so it is not shipped in the app (it would only add to the precache). The transparent cut-outs are in `brand/` for slides and print.
- **D21. The "How it works" phone screenshots were recaptured from this branch (12 Dec).** `home/assets/screens/s1-s7.webp` showed the old green UI. Same scenario, routes, language and size as Salwa's `p4-salwa/capture_screens.mjs` (fictional S1, Bangla, 390 x 844, DPR 2, blurred-by-default rules and Simulated badges as the app shows them), encoded with her `to_webp.py` (360 px, q70; 15 to 22 KB each). Her script judged a screen ready by "an h1 is visible", which during a page transition is still the old page's h1, so the first run caught a half-faded screen, a blank one and the signals page before its strings loaded. `capture_how.mjs` waits for the new URL, a single translated h1, full opacity and no loader. The alt texts still describe each screen and are unchanged.
- **D22. The mobile bottom navigation from the brief was not added.** Every screen already pins its one primary action in `BottomActionBar` (spec 6.3 rule 2). A second bar crowds 320 to 360 px and QuickExit.
