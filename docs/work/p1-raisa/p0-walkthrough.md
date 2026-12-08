# The P0 look-and-feel code, in plain lines (p1-raisa)

Salwa built it on `p0/raisa` on Monday; I finished the late primitives on Tuesday morning. What each part does:

1. `core/theme/tokens.css` holds every colour of spec 6.1 as a CSS variable; Tailwind's token names (`bg-paper`, `text-ink`, `bg-primary`) point at them, so no module ever writes hex.
2. It also switches to the Bangla fonts and a taller line height when `html[lang=bn]`, draws the 3 px green focus ring, gives the safe-area padding helpers, and turns every animation into a blink under reduced motion.
3. `core/theme/fonts.ts` loads the four self-hosted font families (no remote fonts); `motion.ts` holds the framer-motion variants of spec 6.4 and `useMotion()` returns the reduced-motion versions when the phone asks for them.
4. `core/i18n/index.ts` starts i18next synchronously with the shared `core` words bundled, and loads each module's `i18n/<lang>.json` lazily as a namespace named after the module folder; a missing file is just empty.
5. The language is the saved choice (`dt.lang`), else Bangla inside `/app` and English on the public site; it sets `html[lang]` on every change.
6. `core/state/ui.ts` is a small zustand store in memory only: the language, the toasts, and the `danger` and `under18` flags, which die with the tab because the age answer must never be stored.
7. `core/ui` holds the shared primitives (Button, Card, ChoiceChips, BottomActionBar, PageHeader, Sheet, Field, StatusBadge, SimulatedBadge, EvidenceLabel, PinPad, Toaster, and the late Dialog, Tabs, Toggle, Accordion, Stepper, Reveal, Skeleton, EmptyState, IconButton, TextArea): token colours, 44 px targets, accessible names, strings from i18n.
8. `format.ts` gives `num`, `date` and `time` in Bangla or English digits on Dhaka time, so no screen formats numbers by hand (but `tel:` links keep ASCII digits).
9. `Gallery.tsx` at `/__gallery` shows every primitive in the current language, so we can check both languages at 360 and 1440 px.
10. `.claude/skills/deeptrace-ui/SKILL.md` is spec 6 plus the CLAUDE.md rules and the primitive list, loaded before any screen work; `docs/work/p0-raisa/` records the plan, the decisions (for example `bg-ink opacity-40` for overlays) and the progress.
