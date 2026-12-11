---
name: deeptrace-ui
description: DeepTrace's design system and UI rules (colour tokens, Bangla and English type, mobile-first layout, motion, voice, core/ui primitives). Load it FIRST, before writing or restyling any screen, page, component, copy string or Tailwind class in apps/web, including module pages under src/modules, the public homepage, the partner shell, print pages and the dev Gallery, even when the request only says "build the page", "fix the layout", "add a button" or "translate this". It wins any conflict with frontend-design or other UI skills.
---

# deeptrace-ui

DeepTrace is a Bangla-first PWA for survivors of image-based abuse. People open it in a frightening moment, often on a
cheap phone, sometimes on a shared one. The look is **calm authority**: steady, plain, kind. Every rule below exists
so a frightened person on a 360 px screen can act without being alarmed, exposed or confused.

## How to use this skill

1. Build with the `core/ui` primitives (inventory below). Make module-specific variants inside your module; do not edit `core/**`.
2. Use the Tailwind token names (`bg-paper`, `text-ink`, `text-muted`, `border-edge`, `bg-primary`, `rounded-card`, `font-display`, `max-w-app`...). Never write raw hex in a module.
3. Put every visible string in your module's `i18n/en.json` and `i18n/bn.json` with identical keys (T-I18N fails otherwise). Read them with `useTranslation('<moduleId>')`; shared words (Next, Back, Skip, Not now, Exit...) are in the `core` namespace.
4. Check the screen at 360 to 430 px first, then 1440 px, in **both** languages: no horizontal scroll, 44 px targets, Bangla wraps rather than truncates.

## core/ui inventory (import from `core/ui` by relative path, e.g. `../../../core/ui` from a module page)

| Primitive | Use |
|---|---|
| `Button` | variants `primary`, `secondary`, `ghost`, `danger` (outlined), `ink` (QuickExit style); `block` for full width; min 44 px; labels wrap |
| `Card` | surface panel, 16 px radius, soft shadow; `interactive` adds desktop lift |
| `ChoiceChips` | single (radiogroup) or `multiple`; nothing pre-selected; pass `onSkip` so Skip is offered |
| `BottomActionBar` | the screen's one primary action (plus Not now under it); sticky, safe-area, rises above the keyboard |
| `PageHeader` | optional Back, the page's only h1, optional subtitle; leaves room for QuickExit |
| `Sheet` | bottom sheet (Radix dialog): use instead of centred dialogs |
| `Field` + `TextInput` | label above, hint, error, wired with aria-describedby |
| `StatusBadge` | tones `neutral`, `success`, `warn`, `danger`, `info`; words carry the meaning |
| `SimulatedBadge` | on every simulated thing (partner replies, monitoring alerts, mock platforms) |
| `EvidenceLabel` | registry labels: observed, survivor_reported, reported, officially_verified |
| `PrototypeRibbon` | "Prototype · fictional data" strip |
| `LanguageToggle` | instant bn/en switch, remembered in `localStorage['dt.lang']` |
| `PinPad` | 4 to 8 digit PIN; `onSubmit(pin)` returns true or false; clears after a wrong PIN |
| `Toaster` + `useUi().toast(text, tone)` | polite live-region messages |
| `num`, `date`, `time` (`format.ts`) | Bangla or English digits, Dhaka time; never for `tel:` or `href` |

Motion: `core/theme/motion.ts` (`useMotion()` returns the variants, already reduced-motion safe). UI state:
`core/state/ui.ts` (`useUi`: lang, toasts, in-memory `danger` and `under18`). Late P0 adds IconButton, Dialog,
Stepper, EmptyState, Skeleton, Reveal, Accordion, Tabs, TextArea, Toggle; check `core/ui/index.ts` for what exists.

## Quiet Dawn (branch `redesign/quiet-dawn`): where it differs from spec section 6 below

On this branch the look is "The Quiet Dawn" (`docs/work/redesign-quiet-dawn/`). The rules of spec 6 still hold
(disguise, Bangla, mobile, never colour alone); only the palette, type and motion values change. Use the token names,
never hex.

- **Palette** (`core/theme/tokens.css`): `ink` Deep Ink #202C45, `muted` #526079, `paper` Morning Light #FFF8F3,
  `primary` Midnight Harbor #0F3566, `night` Observatory #0C1935, `indigo` Twilight Indigo (sidebar), `iris` and
  `coral` (decoration only), their text twins `iris-ink` #4F5788 and `accent-ink`/`coral-ink` #9E3B47, light tints
  `porcelain`, `lilac`, `peach`, `silver`; on navy use `periwinkle` and `night-muted` for text. Status pairs:
  `success`/`success-bg`, `warning`/`warning-bg`, `danger`/`danger-bg`, `info`/`info-bg`.
- **Never as text on light:** `coral` (2.6 to 3.4:1), `iris` (3.0 to 3.9:1). Never white or ink on a coral fill.
- **Gradients** (backgrounds only, never behind body text without an opaque card): `bg-first-light` (landing,
  unlocked app mesh), `bg-midnight` (partner, numbers band, map), `bg-embrace` (support, consent, why-panels),
  `bg-clarity` (evidence, analysis), `bg-coral-thread` (short accents), `bg-blue-hour` (welcome, next step).
- **Surfaces:** `Card` tones `surface`, `clarity`, `embrace`, `sanctuary`, `observatory`; for a link or list item
  use `CARD_TONES[tone]` from `core/ui`. Opacity modifiers work on every colour (`bg-surface/80`).
- **Type:** display Manrope (en) / Noto Serif Bengali (bn); UI Inter / Hind Siliguri; hashes, case codes and
  signatures in `font-mono` (IBM Plex Mono). Bangla headings get line-height 1.3 or more automatically.
- **Radii:** `rounded-input` 12, `rounded-card` 20, `rounded-panel` 24, `rounded-hero` 28. Shadows `shadow-soft`,
  `shadow-lift`, `shadow-glow` are navy-tinted.
- **Graphics** (`core/graphics`, all `aria-hidden`, colours from tokens): `CoralThread`, `SanctuaryLayers`,
  `TraceFragments`, `Horizon`, `LayeredPages`, `JamdaniLattice`, `KanthaStitch`, `MeshBackdrop`, `TraceLoader`
  (a `role="status"` loader), `AnalysisPlanes`, `ConnectionRibbons`, `BrandMark` (public, partner and demo only, never
  inside `/app`). `PageHeader` takes an `art` slot (shown from 768 px). `Timeline` lists custody, matches and steps.
- **Motion:** easing `ease-dawn` / `EASE_DAWN` (0.22, 1, 0.36, 1); `DUR` micro 0.18, page 0.28, context 0.9,
  sequence 1.8 s. A contextual animation plays once, on a real state change (a seal stage, a server answer, an
  acknowledgement), never on a timer that pretends. Loops (mesh, thread) use `useLoop()`: paused offscreen, in hidden
  tabs and with reduced motion. QuickExit and emergency actions are never delayed.

## Do and do not (from CLAUDE.md)

- No image pixels leave the device. The API takes JSON only, 64 KB at most.
- Fail closed: classifier unsure or erroring means blur. Wrong PIN shows nothing. Rule cannot run means show helplines.
- Never invent a statistic, law section or phone number. Use only the proposal and keep its [n] reference.
- Demo data is fictional and non-explicit. Simulated things carry the Simulated badge.
- Never say an image is "real" or "fake". Never "your fault", "victim", "perpetrator" or "dangerous".
- Every visible string goes through i18n in both `bn` and `en`. Bangla is the default in `/app`. Digits via `core/ui/format`.
- Every question has Skip or Not now. No pre-ticked consent. Images blurred by default. No autoplay, no push notifications.
- No analytics, trackers, CDNs or remote fonts. In the demo the network panel shows only localhost.
- Age answer is never stored; the child path writes nothing.
- Mobile first: design at 360 to 430 px, 44 px targets, no horizontal scroll, QuickExit always visible.
- TypeScript strict, React function components, Tailwind with tokens (no raw hex in modules). Use `core/ui` primitives; build variants inside your module.
- Touch only your slice's paths; `core/**` is frozen for modules. No new dependencies.

---

# Spec section 6 (verbatim from DEEPTRACE_BUILD_SPEC.md)

## 6. Design system, bilingual and mobile rules

P0 Raisa turns this section into `.claude/skills/deeptrace-ui/SKILL.md` and `core/theme/tokens.css`. Name: **calm authority**: trustworthy like a legal service, warm like a counsellor, never alarming. It reads as one family with the sample homepage: deep green, off-white and black, a serif display face, generous rounded photography.

### 6.1 Colour tokens (contrast measured with the WCAG 2.1 formula; body text needs 4.5, large text and UI 3.0)

| Token (CSS variable) | Hex | Role | Pair and ratio |
|---|---|---|---|
| `--paper` | `#F6F3EC` | Page background, off-white | ink on paper 16.7 |
| `--surface` | `#FFFFFF` | Cards, sheets | |
| `--ink` | `#101512` | Text; **QuickExit background** | |
| `--ink-muted` | `#4B5A52` | Secondary text | on paper 6.6, on surface 7.3 |
| `--line` | `#DDD8CC` | Decorative dividers only | 1.3, never a control border |
| `--edge` | `#6F7F75` | Input and control borders | on paper 3.8, on surface 4.2 |
| `--primary` | `#0E4D3A` | Deep green: primary actions, links, focus ring | white on primary 9.8; on paper 8.9 |
| `--primary-hover` | `#0A3A2B` | Pressed and hover | white on it 12.7 |
| `--primary-soft` | `#E2EFE8` | Selected chips, info panels | primary on it 8.3 |
| `--night` | `#0B100D` | Black bands (numbers band, partner shell) | white on night 19.2 |
| `--night-muted` | `#A8B8AE` | Secondary text on night | 9.3 |
| `--accent` | `#E8A33D` | Amber: giant numbers on night, highlights, thin rules | on night 8.9; **never text on light (1.95)** |
| `--accent-ink` | `#8A5A00` | Amber text on light | on paper 5.35; on `--warn-bg` `#FBEFD5` 5.2 |
| `--danger` | `#B3261E` | Errors and the danger screen only; never a fill behind long text | on paper 5.9; on `#FBE9E7` 5.6 |

Evidence-label chips (registry, map edges, pack) are never colour alone: **Observed** = outlined, eye icon; **Survivor-reported** = outlined, user icon; **Reported** = filled `--ink`, send icon; **Officially verified** = filled `--primary`, check-seal icon. Map edges differ by line style as well as colour: Observed forward solid, Matching copy dashed, Survivor-reported link dotted. Do not use orange on white for text; white on `--accent` is 2.2 and is banned.

### 6.2 Type, spacing, shape

- Display (headings, giant numbers): **Source Serif 4** (600, 700) for `en`; **Noto Serif Bengali** (600, 700) for `bn`. UI: **Inter** (400, 500, 600) for `en`; **Hind Siliguri** (400, 500, 600) for `bn`. `html[lang=bn]` switches families, adds about 10 percent line-height (body 1.7), never applies letter-spacing, never uses italics or all-caps.
- Scale, mobile to desktop: display 38 to 72, h1 30 to 44, h2 24 to 32, h3 19 to 22, body **16 minimum in `/app`** (inputs 16 so iOS does not zoom), small 14, micro 12 (badges only).
- 4 px grid. Gutters 16 (phone), 24 (tablet), 32 (desktop). `/app` is a 720 px reading column; the homepage max width is 1200 px.
- Radii: 10 inputs and chips, 16 cards, 28 hero and photo cards, full pills. Shadows soft: `0 1px 2px rgb(16 21 18 / .06), 0 8px 24px rgb(16 21 18 / .07)`.
- Numbers and dates: `core/ui/format.ts` (`num(n, lang)`, `date(d, lang)`) using `Intl` with `bn-BD` or `en-GB` and time zone `Asia/Dhaka`; ASCII digits inside `tel:` and `href`.

### 6.3 Mobile-first rules (the survivor app must be perfect on a phone)

1. Design at **360 to 430 px** first, then 768, 1024, 1440. Test widths in Playwright: 360, 390, 430, 768, 1440. On desktop `/app` is the centred 720 px column with a calm side illustration from 1024 px.
2. **One primary action per screen**, in a sticky `BottomActionBar` that respects `env(safe-area-inset-bottom)` and rises above the on-screen keyboard (use `visualViewport`). `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`; use `svh`/`dvh`, never `100vh`.
3. Tap targets at least 44x44 px; big `ChoiceChips` and cards instead of dropdowns; no hover-only behaviour; sheets slide up from the bottom instead of centred dialogs.
4. **QuickExit is always visible**, top-right, ink background, white label "দ্রুত বের হন" / "Exit" (proposal Appendix C), never red. Esc twice also exits on desktop.
5. No horizontal scroll at 360 px (assert `scrollWidth <= innerWidth`). Bangla strings run about 25 percent longer: design buttons to wrap to two lines, never truncate with an ellipsis. The layout must survive the browser text size set to "very large" (Android font scale 1.3).
6. Forms: labels above fields; numeric PIN uses `inputmode="numeric"`; `autocomplete="off"` on sensitive fields; `autocapitalize="off"` on URLs.
7. Never show a user image unblurred unless classified `safe`; even then small, with a Hide toggle. `/app` stays light (calmer, cheaper screens); only the partner shell is dark.
8. Focus ring: 3 px `--primary` offset 2; every control reachable by keyboard; `aria-live` for toasts; `prefers-reduced-motion` honoured.

### 6.4 Motion (`core/theme/motion.ts`, framer-motion variants)

| Variant | Use | Spec |
|---|---|---|
| `reveal` | Homepage sections on scroll | opacity 0 to 1, y 16 to 0, 0.5 s, ease `[0.22, 1, 0.36, 1]`, once |
| `stagger` | Card grids, chips, list items | children 0.06 s apart |
| `press` | Buttons | scale 0.98 on tap |
| `lift` | Cards on hover, desktop only | y -2, shadow up |
| `stepSlide` | Intake screens, stepper | x 24 to 0 with fade; reversed on Back |
| `sealLock` | **The signature moment** after sealing | (1) the fingerprint path draws 0.8 s, (2) the shackle closes 0.25 s spring, (3) chip "Sealed · 12:41" pops; at most 1.4 s |
| `edgeDraw` | Map edges | stroke-dashoffset 0.6 s, in first-seen order |
| `countUp` | Numbers band | 0 to value over 1.2 s when in view |

With `prefers-reduced-motion: reduce` every variant is a 0.2 s fade and `sealLock` shows its end state.

### 6.5 Voice, imagery, public site versus neutral app

- **Voice:** Bangla first, short plain sentences, "you" (আপনি). Base wording from proposal Appendix C (for example: "এটি আপনার দোষ নয়। সিদ্ধান্ত আপনার।", "ছবিটি আপনার ফোনেই থাকে। আমরা শুধু একটি \"ফিঙ্গারপ্রিন্ট\" রাখি।", "এটি একটি ইঙ্গিত, রায় নয়।"). All Bangla is **draft for native-speaker and expert review** (proposal 8.3, Appendix A item 24); Raisa reads every Bangla string aloud once in P5.
- **Imagery (an ethics rule):** never identifiable people as victims; nothing sexualised or distressing; no hooded hackers or crying women; no blurred nude silhouettes. Use hands holding a phone, Dhaka streets at dusk, rickshaw-art patterns, a campus corridor, a riverside, a tea garden, *nakshi kantha* textures, a padlock or seal motif. Where the photographs come from, who checks them and what happens if they are missing: section 7.1. **Fallback:** the hero and cards use generated SVG patterns (kantha stitch lines in `--primary` on `--paper`); the site is never blocked on photography.
- **Public site (`/`)** shows the DeepTrace brand and defaults to English unless a language was chosen. **The app (`/app`)** shows no brand: tab title "Notes", neutral favicon, default Bangla. `index.html` ships neutral, so a survivor never sees the brand even for a moment; `PublicShell` swaps title and icon at runtime. For the same reason there are no Open Graph tags.
