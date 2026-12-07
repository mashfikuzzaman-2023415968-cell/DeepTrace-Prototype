# p0-raisa plan: Look and feel (Phase 0, Mon 7 Dec; built by Salwa at the user's request)

**Context.** Every P1 screen depends on this slice: the colour and type tokens behind `tailwind.config.ts`, self-hosted fonts, motion presets, the 13 `core/ui` primitives, bilingual i18n, and small UI state. Taeen's spine already expects these:
- `main.tsx` eagerly globs `core/theme/tokens.css`, `core/theme/fonts.ts` and `core/i18n/index.ts`.
- QuickExit calls `useTranslation('core')` with the key `exit`.
- The shells read `document.documentElement.lang`.
- The router serves the default export of `core/ui/Gallery.tsx` at `/__gallery` in dev.
- Module manifests lazy-load `modules/*/i18n/{en,bn}.json`.

I work on branch `p0/raisa`, made from `scaffold`; the user pushes it. Once the plan is approved I copy it to `docs/work/p0-raisa/plan.md` and write `concept.md`, a 12-bullet summary reused from p0-salwa that notes Salwa built this slice.

## Skills loaded
- `skill-creator`, to write `.claude/skills/deeptrace-ui/SKILL.md`. This skill is a deliverable of this slice.
- `code-review` (low) before the push.
- `frontend-design` and `ponytail` are not installed on this laptop. I follow spec section 6 and the CLAUDE.md rules by hand, and `deeptrace-ui` wins any conflict.

## Files to create (all inside the p0-raisa paths)
**`core/theme/`**
- **`tokens.css`**: `:root` defines the variables the Tailwind config uses, with the spec 6.1 hex values: `--paper`, `--surface`, `--ink`, `--ink-muted`, `--line`, `--edge`, `--primary`, `--primary-hover`, `--primary-soft`, `--night`, `--night-muted`, `--accent`, `--accent-ink`, `--danger`. It also defines `--warn-bg` and `--danger-bg`.
  - `--font-display` and `--font-ui` switch on `html[lang="bn"]` to Noto Serif Bengali and Hind Siliguri, with line-height 1.7 and no letter-spacing.
  - A global `:focus-visible` ring (3 px, primary, offset 2) and a 16 px body.
  - `env(safe-area-inset-*)` helpers, and a `prefers-reduced-motion` rule.
- **`fonts.ts`**: `@fontsource` imports of the exact weights (Source Serif 4 at 600/700, Inter at 400/500/600, Noto Serif Bengali at 600/700, Hind Siliguri at 400/500/600). They are self-hosted, with no CDN.
- **`motion.ts`**: framer-motion variants `reveal`, `stagger`, `press`, `lift`, `stepSlide`, `sealLock`, `edgeDraw`, plus `countUp(to, ms)`.
  - `useMotion()` returns a 0.2 s fade version of these when reduced motion is on; `sealLock` jumps to its end state.

**`core/ui/`**: one file per primitive, each with a docstring, Tailwind tokens only and no raw hex.
- **Button**: `primary`, `secondary`, `ghost`, `danger` and `ink` variants. `ink` is for QuickExit and is never red. Minimum height 44 px.
- **Card**.
- **ChoiceChips**: single or multi select, `role="radiogroup"` or a checkbox group, nothing pre-selected, and an optional Skip chip.
- **BottomActionBar**: sticky, safe-area padding, and moves up with the keyboard through `visualViewport`.
- **PageHeader**: back button and title.
- **Sheet**: a bottom sheet built on `@radix-ui/react-dialog`.
- **Field**: label, hint and error, with `aria-describedby`. Also **TextInput**.
- **StatusBadge**.
- **SimulatedBadge**.
- **PrototypeRibbon**.
- **LanguageToggle**.
- **PinPad**: 4 to 8 digits, 44 px keys and masked dots. `onSubmit(pin)` hands the PIN up and the pad never stores it; it clears after a wrong PIN.
- **Toast**: driven by `state/ui`, with `aria-live="polite"`.
- `index.ts` re-exports every primitive.
- **`Gallery.tsx`**: the default export, showing every primitive and the token swatches in both languages. It is dev only, at `/__gallery`.
- **`format.ts`**: `formatNumber` and `formatDate`, with Bangla digits for `bn`. It is late P0, but it is small, so I build it tonight.

**`core/i18n/`**
- **`index.ts`**: i18next with react-i18next, using the `core` namespace from `core.en.json` and `core.bn.json`, which are bundled.
  - Module namespaces load lazily through `import.meta.glob('../../modules/*/i18n/*.json')`, using a custom backend. Zero modules works.
  - `setLang(lang)` saves to `localStorage['dt.lang']` and sets `html[lang]`.
  - The default language is `bn` under `/app` and `en` on `/`.
  - It exports `i18n`, `setLang`, `currentLang` and `loadNamespace`.
- **`core.en.json`** and **`core.bn.json`**: next, back, skip, notNow, exit, delete, cancel, prototype, simulated, locked, close, done, pin.enter, pin.wrong, pin.wait, and the gallery labels. The Bangla text comes from proposal Appendix C where it exists, for example `exit` is "দ্রুত বের হন".

**`core/state/ui.ts`**
- A zustand store with `lang`, `toasts` (push and dismiss) and the in-memory `danger` and `under18` flags. These are never persisted, because the age answer is never stored.

**`.claude/skills/deeptrace-ui/SKILL.md`**
- Spec section 6 word for word, plus the CLAUDE.md do and do-not list and the primitive inventory.

**Tests**
- **`core/i18n/i18n.test.ts`** (T-I18N):
  - It initialises with zero modules.
  - The en and bn key sets are equal.
  - `setLang` sets `html[lang]` and localStorage.
  - Module namespace loading with an empty glob does not throw.
- **`core/ui/ui.test.tsx`**, render tests:
  - PinPad: digits mask and submit calls back with the PIN.
  - ChoiceChips: nothing is pre-selected, selection works and Skip is present.
  - Sheet: opens, closes on Escape and traps focus.
  - Button `ink` has no danger class.
- **`e2e/p0-raisa.spec.ts`**: open `/__gallery` at 390x844 and 1440x900.
  - Check there is no horizontal scroll.
  - Check every button is at least 44 px tall.
  - Check that toggling the language changes `html[lang]`.
  - The test skips when the router is not merged.
- **Docs**: `docs/work/p0-raisa/{concept,plan,decisions,progress}.md`.

## Contracts used
- `contracts.ts` `Lang`, and the `ModuleManifest.i18n` shape.
- Spec section 6 (6.1 colour, 6.2 type, 6.3 mobile, 6.4 motion).
- Appendix C Bangla strings.
- The variable names in `tailwind.config.ts`, which is frozen and read only.

## Screens (390 and 1440 px)
- Only `/__gallery`, which is dev only. It is one column at 390 px and sits in a `max-w-site` grid at 1440 px.
- Every primitive is mobile first, with 44 px targets and no horizontal scroll.

## Endpoints
None.

## Risks
- **Spine not merged**: the router, `main.tsx` and QuickExit are not on `scaffold`, so I can't see the gallery live in the shell. I verify it with tests, and with an e2e run in a scratch worktree merged with `p0/taeen`, which I then delete.
- **Bangla wording**: I use only Appendix C strings or plain literal translations, and list them in `decisions.md` for a native-speaker check.
- **jsdom has no `matchMedia` and no `visualViewport`**: the code guards both.
- **Radix focus trap in jsdom**: the test asserts open and close plus Escape, not deep focus order.

## Order of work
1. tokens, fonts, motion.
2. i18n and the JSON files, with T-I18N.
3. `state/ui`.
4. Primitives and their render tests.
5. Gallery, format.
6. SKILL.md, using skill-creator.
7. e2e.
8. `tsc`, eslint, vitest, `npm run own`, `code-review low`; then decisions, progress and the commit `P0: look and feel ...`. The user pushes.

## Cut line and late P0
- **Tonight (the cut line)**: tokens, fonts, motion, i18n, `state/ui`, the 13 primitives, Gallery, SKILL.md, and the tests.
- **Late P0 (Tue 11:00)**: IconButton, Dialog, Stepper, EvidenceLabel, EmptyState, Skeleton, Reveal, Accordion, Tabs, TextArea, Toggle.

## Verification
- `cd apps/web && npx vitest run src/core/i18n src/core/ui && npx tsc -b && npx eslint src/core/theme src/core/ui src/core/i18n src/core/state`
- `npm run own` prints `ownership OK for p0-raisa`.
- In a scratch merge with `p0/taeen` and `p0/sara`: `npm run dev`, then open `/__gallery` and `/app` at 390x844 and 1440x900. QuickExit should show "দ্রুত বের হন" and the fonts should load from localhost only. Run the `p0-raisa` e2e there too.
