# p1-salwa progress: Public homepage (`/` and `/help`)

## Done (8 Dec 2026)
- **`/`, all 13 sections of spec 7, in en and bn:**
  - nav: sticky, with a menu sheet on phones and Exit
  - kantha hero
  - highlights carousel: scroll-snap, keyboard arrows, dots
  - numbers band: 48.5% count-up and four figures, each with its [n]; the "0" is labelled as our design rule
  - how it works: 7 steps with phone placeholders
  - fictional spread map
  - re-spread loop
  - four law cards, each with "not legal advice"
  - seven promises
  - who it serves (7 tabs)
  - institutions: hypothesis prices, break-even, mailto pilot request
  - FAQ (8)
  - CTA band
  - footer: tel: helplines [12], links, Presenter, team, credits
- **`/help`:**
  - the 999 danger card first
  - six tap-to-call helplines, including Bangladesh Bank 16236
  - "in the first hour" (5 steps)
  - Start your private record
- **Figures:** every figure, law section and number was checked against the proposal (48.5% and 12% [1], 213/2,141 [14], 60,808 [13], AUC 0.58 [23], PCA s.8(2), PCSW 01320000888, 16236, 16699, 1098, 1.5, 1.0 and 10 lakh, 34 lakh, 142, the 90-day pilot).
- **Tests:**
  - T-CREDITS: `credits.test.ts`.
  - Render test: `home.test.tsx`. It checks the 13 sections in order, a source on every figure, the hypothesis badge on every price, mailto, that the toggle swaps the h1, and that `/help` has 999 first.
  - e2e: `e2e/p1-salwa.spec.ts` on mobile 390 and desktop 1440. It checks the sections, no horizontal scroll in en and bn, only localhost, that the toggle changes the h1 and html[lang], that Start privately lands on /app with the title "Notes", and /help. 8 of 8 pass.

## Screenshots (`img/`)
`home-390-en.png`, `home-390-bn.png`, `home-1440-en.png`, `home-1440-bn.png`, `help-390-en.png`, `help-390-bn.png`. They are full-page, taken after scrolling so the reveals have run. scrollWidth equals the viewport width in every one.

## Lighthouse
Not run: Lighthouse is not installed on this laptop, and adding it is a new dependency. To do: run it once in Chrome DevTools (mobile) on `npm run demo` and record the scores here.

## Known issues
- **The Request a pilot address is a placeholder** (`contact.ts`, `TODO(salwa)`). Salwa sends the real team address, then replace it.
- **The "How it works" phones are placeholders** until the real S1 screenshots arrive (P4).
- **Bangla is a draft** for Raisa's read-through (P5).
- **`gh` is not installed:** the PR is opened in the browser with `.github/pull_request_template.md`.

## Reviews and gate
- **`code-review` (low):** no findings.
- **`simplify`:** applied.
  - One `HelplineList` shared by the footer and /help.
  - The numbers band maps its small figures, and the giant count-up re-renders only its own line.
  - The nav uses core `Button` for Exit and Menu.
  - `Wordmark` gained `onNight`, and its link goes to `/#hero`, so it also works from /help.
  - The tab panels' styles moved to an inner div, so Radix's `hidden` works.
  - Removed the dead `KanthaPattern` tone and three unused strings.
  - `NAV_IDS` replaces the key list.
  - e2e uses typed JSON imports, branches on viewport width and reads all sections in one call.
  - Skipped: moving the jsdom stubs to `vitest.setup.ts` (outside this slice), and a pre-rendered hero image (a new asset; SVG is fine).
- **`npm run check`:** "check OK for p1-salwa" (tsc, ESLint, Vitest, Playwright 8/8).
- **`npm run own`:** "ownership OK for p1-salwa".
