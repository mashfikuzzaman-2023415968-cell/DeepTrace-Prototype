# p0-raisa progress

## Mon 7 Dec 2026 (built by Salwa for Raisa's branch)

**Done (cut line):**
- `core/theme`:
  - `tokens.css` (every 6.1 variable plus warn-bg and danger-bg, bn type switch, focus ring, safe-area helpers, reduced motion).
  - `fonts.ts` (four self-hosted fontsource packages, exact weights).
  - `motion.ts` (the 8 variants and `useMotion()` reduced-motion twins).
- `core/i18n`:
  - Bundled `core` namespace in bn and en.
  - Lazy module namespaces through a glob backend; works with zero modules.
  - Saves to `dt.lang`; bn by default in `/app`, en on `/`; sets `html[lang]`.
- `core/state/ui.ts`: zustand store for lang, toasts and the in-memory danger and under18 flags.
- `core/ui`:
  - Button (with the `ink` QuickExit style), Card, ChoiceChips, BottomActionBar, PageHeader, Sheet, Field and TextInput, StatusBadge, SimulatedBadge, PrototypeRibbon, LanguageToggle, PinPad, Toaster.
  - Pulled forward from late P0: EvidenceLabel and `format.ts` (`num`, `date`, `time`).
  - `Gallery.tsx` at `/__gallery`.
- `.claude/skills/deeptrace-ui/SKILL.md`: spec 6 word for word, the CLAUDE.md rules and the primitive inventory.

**Checks:**
- `tsc -b`, eslint and vitest are green. T-I18N has 5 tests on this branch. The render tests (PinPad, ChoiceChips, Sheet, EvidenceLabel, Button) have 10.
- `npm run own` prints "ownership OK for p0-raisa".
- Scratch merge of main, p0/taeen, p0/sara and p0/raisa, made in a temporary worktree and then deleted:
  - No conflicts. 74 vitest tests pass; T-I18N has 20 there, covering every module placeholder.
  - `e2e/p0-raisa.spec.ts` passes 6 of 6 on the mobile and desktop projects: no horizontal scroll at 360 and 1440 px in bn and en, every button at least 44 px, and the toggle flips `html[lang]` and survives a reload.

**Screenshots:** `shots/gallery-{390,1440}-{bn,en}.png`, taken from the scratch merge. In a full-page shot the sticky action bar shows mid-page; that is how a full-page capture draws a sticky bar, not a layout bug.

**Found and fixed:** the PinPad OK key rendered blank because two background classes fought. It now has its own class string.

**Late P0 (Tue 11:00):** IconButton, Dialog, Stepper, EmptyState, Skeleton, Reveal, Accordion, Tabs, TextArea, Toggle.

**Open:**
- Raisa reads the new Bangla strings aloud. They are listed in `decisions.md`.
- Taeen's shells should mount `<Toaster />` and can use `PrototypeRibbon`.

**Code review (low):** one finding, now fixed: PinPad did not handle an `onSubmit` that throws. It now fails closed: the PIN is cleared, the wrong-PIN message shows and the pad stays usable. A test covers it.

## Tue 8 Dec 2026 (late P0, Raisa)

**Done:** IconButton, Dialog, Stepper, EmptyState, Skeleton, Reveal, Accordion, Tabs, TextArea, Toggle in `core/ui`, each exported from `index.ts` and shown in `Gallery.tsx` in bn and en (with a "Jump to" index). Accordion open and close keyframes are in `tokens.css`; reduced motion shortens them to a blink.

**Checks:** `npm run check` prints "check OK for p0-raisa": 107 vitest tests, with render tests for Dialog, Tabs, Toggle and Reveal, and 6 of 6 Playwright tests in `e2e/p0-raisa.spec.ts`. `npm run own` prints "ownership OK for p0-raisa".
