# p3-taeen plan: Evidence pack (spec 8.3; FR-7.1 to 7.4)

Skills: deeptrace-ui, frontend-design, ponytail (full); code-review low and simplify before the PR.

## Files (all in `modules/pack/**`, `e2e/p3-taeen.spec.ts`, `docs/work/p3-taeen/**`)
- `lib/model.ts`: `PackChoice` (saved in `case.ext.pack`) and `buildPackModel(choice)`: plain data for the print page, read
  field by field from the store (allow-list, like core `buildPackSummary`): no blob, no blobId, no pixels.
- `lib/model.test.ts`: T-PACK (only chosen items; registry only with `includeIn` of the variant; signals only with
  `includeInPack`; no `blob`/`data:image` anywhere in the model).
- `pages/PackPage.tsx` (`/app/pack`): variant (PCSW or police · lawyer; committee and platform shown as "coming"),
  evidence (none preselected, "Select all"), registry entries that the person marked for this variant, signals switch
  (off; only when a chosen item has a signal marked for the pack), optional recipient name, story switch (off; only when
  there is free text). Preview saves the choice and opens the print page.
- `pages/PackPrintPage.tsx` (`/app/pack/print`, PrintShell, A4 `@page`): 9 sections of spec 8.3, the watermark on every
  printed page, "Save as PDF" (`window.print()`, custody `exported`).
- i18n `en.json` / `bn.json`; hub tile "Prepare a pack" (order 50).

## Contracts used
`caseStore.getActiveCase, getExt/setExt('pack'), listEvidence, listRegistry, listCustody, verifyCustody, getGraph, getPlan,
appendCustody`; `legal.api.legalCardTitle` (law card titles); plan step titles from the `legal` i18n namespace.

## Cut (applied up front)
Lawyer section citations (the legal api exposes card titles, not citations): both variants share the layout; the
lawyer variant adds the law card titles and the R13 lower-tier line. Distribution: counts and earliest seen, no table.

## Tests
T-PACK (Vitest); `e2e/p3-taeen.spec.ts`: S1 → choose → print page has the s.65B(4) heading, no `<img>` with blob or
data source, no horizontal scroll, only localhost; both viewports. PDF read back once by hand.
