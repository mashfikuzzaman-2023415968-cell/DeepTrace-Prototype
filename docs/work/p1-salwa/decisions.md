# p1-salwa decisions

- **Imagery: SVG only today.** Salwa's decision (8 Dec). The hero and CTA use the generated `KanthaPattern`; `public/home/` is empty and `credits.json` is `[]`. T-CREDITS passes with zero photos and guards any photo added later.
- **Request a pilot: placeholder address.** Salwa's decision. `contact.ts` uses `pilot-address-pending@example.invalid` (the `.invalid` domain can never deliver). It must be replaced with the team address before the demo.
- **Tabs and accordion: `@radix-ui/react-tabs` and `@radix-ui/react-accordion`** (already installed). Core has no Tabs or Accordion primitive yet (late P0).
- **Cut line applied by design.** HowItWorks is a vertical timeline at every width (no sticky stepper); no image in the tabs panel; no carousel arrow buttons (swipe, drag and the keyboard Left and Right arrows still work).
- **Spread map is hand-drawn SVG, not xyflow.** It is a small fictional illustration, and SVG keeps the homepage bundle light. Edge styles follow spec 6.1: forward solid, copy dashed, reported dotted.
- **The figure sources are proposal reference numbers** shown as "[n] short title" (`Source.tsx`), with the digits in the reader's language. Reference titles stay in English in both files: they are citations.
- **The giant 48.5% counts up in thousandths** (`countUp(485)` divided by 1000), because `countUp` rounds to whole numbers and the decimal should animate too.
- **`/help` reuses the site nav and footer**, so Exit and the language toggle are there too.
- **e2e reads the i18n JSON with `fs`**, because Playwright's loader rejects JSON imports without an import attribute.
- **Lighthouse not run.** It is not installed here, and installing it would add a dependency. Run it once from Chrome DevTools (mobile profile) on `npm run demo`.
- **New strings beyond the plan's list:** `brand`, `nav.main`, `nav.close`, `nav.sheetTitle`, `hero.trust.label`, `hl.hint`, `how.intro`, `loop.intro`, `spread.never`, `spread.mapLabel`, `spread.legend`, `inst.*.body`, `inst.subject`, `inst.proposal`, `cta.body`, `footer.links`, `footer.about`, `footer.sources`, `footer.sourcesNote`, `help.intro`, `help.bb`, `help.back`. All come from the same proposal sections.
