# p0-raisa decisions

- Built by Salwa for Raisa's branch; Raisa reviews the Bangla strings and the Gallery on a phone.
- `format.ts` exports `num`, `date` and `time` (spec 6.2 names), not `formatNumber` and `formatDate` as the plan said.
- Pulled forward from late P0: `EvidenceLabel` (its render test is in the P0 brief) and `format.ts` (PinPad needs Bangla digits).
- Source Serif 4 ships only as `@fontsource-variable/source-serif-4`; `fonts.ts` imports its `wght.css` axis, and tokens.css names the family "Source Serif 4 Variable".
- `--warn-bg` and `--danger-bg` are not in `tailwind.config.ts` (frozen), so primitives use `bg-[var(--warn-bg)]`, a variable, never raw hex.
- `bg-ink/40` does not work with CSS-variable colours in Tailwind 3; the Sheet overlay uses `bg-ink opacity-40`.
- react-i18next `useSuspense: false`: module pages render at once and re-render when their namespace arrives, so no Suspense boundary is needed in the shells.
- A missing module namespace resolves empty (no error), so T-I18N and the app work with zero modules.
- The `danger` and `under18` flags live only in zustand memory and are never persisted.
- Render tests call `cleanup()` themselves and use plain assertions: vitest globals are off and the jest-dom types are not in `tsconfig.app.json` (frozen).
- The e2e spec sets the viewport to 360 and 1440 px itself (the spec asks for those widths; the Playwright projects are 390 and 1440).
- The `deeptrace-ui` skill was written without the skill-creator eval loop (time-boxed P0); its description is written to trigger on any apps/web UI work.
- Bangla, for native-speaker review in P5: `survivor_reported` is "আপনার জানানো" ("reported by you"), because the literal "ভুক্তভোগী" means "victim", which CLAUDE.md bans. Other new strings that are not from Appendix C: পরবর্তী, বাদ দিন, এখন নয়, মুছে ফেলুন, বাতিল, বন্ধ করুন, শেষ, লক করা, the pin.* and status.* strings, and the gallery.* strings.
- Late P0 Bangla strings (read aloud by Raisa, no corrections): লোড হচ্ছে…, খুঁজুন, ধাপগুলো, "ধাপ {{n}}, মোট {{total}}", and the new gallery.* strings (সরাসরি যান, the demo dialog "এই পাতা থেকে বের হবেন?", the stepper steps শুরু / বয়স / পরিস্থিতি / ইচ্ছা, the empty, skeleton, reveal, accordion, tabs, text area and toggle examples).
- Toggle is always controlled by its caller and never starts on, so no consent is pre-ticked.
- Dialog is a bottom sheet on phones and a centred box from `md` up (spec 6.3 rule 3); `alert` gives role="alertdialog" for a step that cannot be undone.
