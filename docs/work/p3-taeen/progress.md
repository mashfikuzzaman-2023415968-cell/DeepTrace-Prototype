# p3-taeen progress: Evidence pack

## Built (FR-7.1 to 7.4)
- `/app/pack`: pack type (PCSW or police · lawyer; committee and platform shown as coming), optional recipient name, sealed items (none preselected, "Select all"), accounts marked for this pack type in the registry, signals switch (only when a chosen item's signal is marked for the pack), note switch (only when there is free text). Preview is disabled until an item is chosen.
- `/app/pack/print` (A4): cover, what happened, evidence (SHA-256, pHash, device and server times, context; no images), custody log with chain status, accounts with labels, distribution, signals with the disclaimer, legal summary, the blank s.65B(4) certificate on its own page with the honest sentence. Watermark on every printed page.
- Hub tile "Prepare a pack".

## Cut
Lawyer section citations; the distribution table (see decisions.md).

## Tests
- T-PACK (Vitest, 2): only chosen items, once each; registry by pack type; signals only when marked; no blob, data image, private note or unchosen item in the model; no story unless opted in and present.
- `e2e/p3-taeen.spec.ts` (2 × 2 viewports): S1 → nothing preselected → Select all → print page has the s.65B(4) heading, s.88A sentence, watermark with the case code, no `<img>`, no `blob:`/`data:image`, no horizontal scroll, only localhost; print without a choice goes back to `/app/pack`.
- PDF saved from Chromium (A4) and read back in bn and en: 3 pages, Bangla shaped correctly, watermark on each page.

## Screenshots (`img/`)
pack and print at 390 and 1440 px, bn and en (8 files).

## Hand-off for Phase 4
- `case.ext.pack` holds the last `PackChoice`; `buildPackModel(choice)` in `lib/model.ts` is the pack as data.
- If Raisa's legal api gains `card(id)` with citations, the lawyer variant can print them in one line.
