# p1-salwa plan: Public homepage (Phase 1, Tue 8 Dec 2026, branch `p1/salwa`)

**Context.** `/` is how the jury, institutions and families understand DeepTrace in two minutes of scrolling (spec 7, NFR-8). Today `/` and `/help` are placeholders. This slice replaces both with the 13 sections of spec 7, in English by default with a finished Bangla version.
- Every figure comes from the proposal and shows its [n] source; prices are marked "hypothesis".
- Imagery is SVG only today (your decision). Request a pilot uses a placeholder address until you send the real one (your decision).
- Branch `p1/salwa` was made from `phase-0` and then fast-forwarded to `origin/main` for contract patch CP-1, which lets `className` strings pass lint.
- On approval this plan is copied to `docs/work/p1-salwa/plan.md`.

## Skills loaded
- `deeptrace-ui`: loaded first; it wins any conflict.
- `frontend-design` and `ponytail` are not installed on this laptop. I follow their rules by hand: deliberate composition, and the smallest complete change.
- `code-review` (low) and `simplify` before the PR.

## Files to create (all inside `modules/home/**`, `public/home/**`, `e2e/p1-salwa.spec.ts`, `docs/work/p1-salwa/**`)
`apps/web/src/modules/home/`:

**Pages** (keep each default export; `module.ts` routes stay unchanged)
- `pages/IndexPage.tsx`: composes the 13 sections and sets each section's `id`.
- `pages/HelpPage.tsx`: `/help`.

**Section components**, under `components/`:

| # | Component | What it shows |
|---|---|---|
| 1 | `SiteNav.tsx` | Wordmark; the anchor links Highlights, How it works, Law, Who it serves, Institutions, FAQ; `LanguageToggle`; **Start privately** (to `/app`); a small Exit (`quickExit` from `core/shells/QuickExit`). Phone: a hamburger opens a `Sheet` with the links and the CTA. Desktop: one row that turns solid with a shadow after 40 px of scroll. |
| 2 | `HeroImageCard.tsx` | Kantha SVG art in a 28 px rounded card with a green gradient; overline, H1, the line "The decision is yours", sub-line, two CTAs, trust row. |
| 3 | `HighlightsCarousel.tsx` | 7 cards in a CSS scroll-snap row. Each card is focusable, and the left/right arrow keys move focus card to card. Dots below. |
| 4 | `NumbersBand.tsx` | `bg-night`: the giant 48.5% in accent with `countUp` when in view, three smaller figures, and the "0 images stored" line, each with its source. |
| 5 | `HowItWorks.tsx` | The 7 steps of 6.2 as a vertical timeline (the cut-line choice) with small SVG phone placeholders labelled "screen preview". The real S1 screenshots come in P4. |
| 6 | `SpreadMiniMap.tsx` | Hand-drawn SVG, not xyflow: origin, 2 forwards (solid line), 2 matching copies (dashed), 1 survivor-reported link (dotted). Edges draw with `edgeDraw` in first-seen order. Legend uses the core `EvidenceLabel`-style chips. Badge: "Fictional example". Honest-limit text from 6.8. |
| 7 | `LoopSteps.tsx` | The six stages of spec 1.3, with the line "monitoring is off by default". |
| 8 | `LawCards.tsx` | Four cards: CSA s.25, CSA s.40, PCA s.4 and s.8(2), Evidence Act s.65B(4). Each has "What it means for you" and "Legal information, not legal advice". |
| 9 | `Promises.tsx` | The seven promises of 6.1, each with a lucide icon. |
| 10 | `ValueTabs.tsx` | `@radix-ui/react-tabs`, already installed; core has no Tabs primitive yet. Tabs: Survivors, Families, PCSW and police, Legal aid, Universities, Factories, NGOs, from 13.1 and 6.10. Phone: a scrollable tab row. Desktop: tabs left, panel right, no image (the cut-line choice). |
| 11 | `InstitutionOffer.tsx` | "Free for survivors, paid by institutions" (17.1); 90-day free pilot; three price cards, each marked "hypothesis"; the break-even line (18.7); **Request a pilot** as a `mailto:` link. |
| 12 | `Faq.tsx` + `CtaBand.tsx` | Eight answers from 24, 9.2 and 9.6 in a `@radix-ui/react-accordion` (installed). Then the band "You do not have to do this alone" with **Start privately** and **Get help now** (`/help`). |
| 13 | `SiteFooter.tsx` | Helplines as `tel:` links with ASCII digits; `/help`; a small "Presenter" link to `/demo`; the prototype note; the four names; photo credits from `credits.json`. Today the credits list is empty and says "Illustrations: generated SVG patterns". |

**Other module files**
- **Shared pieces:**
  - `Section.tsx`: a wrapper with an anchor `id`, `data-section`, a `reveal` on enter (`useMotion().reveal`, `whileInView`, `once`), and an h2.
  - `Source.tsx`: shows `[n]` plus a short reference, for example "[1] BBS and UNFPA 2025".
  - `KanthaPattern.tsx`: the SVG stitch art, drawn only with token colours.
  - `PhoneFrame.tsx`.
- **`content.ts`**: typed lists of i18n keys (cards, steps, tabs, FAQ items), with the reference number next to each key. It holds no visible strings.
- **`contact.ts`**: `PILOT_EMAIL = 'pilot-address-pending@example.invalid'` with a `TODO(salwa)`. The `.invalid` domain can never deliver.
- **`i18n/en.json` and `i18n/bn.json`**: all strings, with identical keys.
- **`credits.json`** (`[]` today) and `credits.test.ts` (**T-CREDITS**):
  - Every file in `public/home/` has an entry, and every entry's file exists.
  - The licence is in the accepted list: CC0, Public domain, CC BY *, CC BY-SA *.
  - `source_url` starts with `https://`, and each file is at most 250 KB.
  - The footer renders every credit.
  - It passes with zero photos.
- **`public/home/.gitkeep`**: the photo folder, empty today.
- **`tools/prep_photos.py`**: not written today. It is only needed once there are photos (P4).

**Tests and docs**
- **`e2e/p1-salwa.spec.ts`**, run on both projects:
  - All 13 `data-section`s are present.
  - `assertNoHorizontalScroll` passes in both languages.
  - The toggle changes the H1 text and `html[lang]`.
  - **Start privately** lands on `/app` with the title "Notes".
  - `/help` shows 999 first.
  - `assertOnlyLocalhost` passes.
- **`docs/work/p1-salwa/`**: `plan.md`, `decisions.md`, `progress.md` (with the Lighthouse numbers), and `img/` (screenshots at 390 and 1440 px in bn and en).

## Contracts and core used
- **UI and motion:**
  - `core/ui`: `Button`, `Card`, `Sheet`, `LanguageToggle`, `StatusBadge`, `EvidenceLabel`, `num`.
  - `core/theme/motion`: `useMotion` (`reveal`, `stagger`, `lift`, `edgeDraw`) and `countUp`.
- **State and i18n:** `core/state/ui` `useUi` (the language), and `react-i18next` `useTranslation('home')`.
- **Spine:** `core/shells/QuickExit` `quickExit` for the nav Exit; `PublicShell` already sets the title "DeepTrace" and mounts the Toaster.
- **E2E helpers:** `e2e/helpers.ts` (`assertNoHorizontalScroll`, `assertOnlyLocalhost`, `setLang`).
- **Not used:** no store, no API, no events. The homepage reads and writes no case data.

## Screens (390 px and 1440 px)
- **Nav**
  - 390: a 56 px bar with the wordmark, a compact toggle, Exit and a menu button; the menu opens a bottom sheet with the links and a full-width Start privately.
  - 1440: one row, `max-w-site`, solid paper with a soft shadow after 40 px of scroll.
- **Hero**
  - 390: an art card 72svh tall, text bottom-left, stacked full-width CTAs, and the trust row wrapping.
  - 1440: 88svh, CTAs inline, the art scales from 1.04 to 1.0 on load (reduced motion: no scale).
- **Highlights**
  - 390: 85vw cards that snap.
  - 1440: about 3.5 cards visible, drag or scroll, `lift` on hover.
  - No arrow buttons (cut line); the keyboard arrows still work.
- **Numbers**
  - 390: the giant figure at 96 px, the others stacked.
  - 1440: the giant figure at 200 px on the left, three figures in a column on the right.
  - The source sits under each figure.
- **How it works**: a vertical timeline at both widths, with a small phone placeholder next to each step.
- **Spread map**
  - 390: the map full width, legend below.
  - 1440: the map 60% on the left, text on the right.
- **Loop**
  - 390: stacked.
  - 1440: six columns.
- **Law**
  - 390: stacked.
  - 1440: 2 by 2.
- **Promises**
  - 390: one column.
  - 1440: a row of 4, then a row of 3.
- **Who it serves**
  - 390: a horizontal tab row with the panel below.
  - 1440: a tab list on the left, the panel on the right.
- **Institutions**
  - 390: stacked cards.
  - 1440: three columns.
- **FAQ and CTA**
  - 390: full width.
  - 1440: the FAQ in two columns, then the dark CTA band.
- **Footer**
  - 390: stacked.
  - 1440: four columns (helplines, links, about, credits).
- **`/help`**: one column at both widths. First a big danger card ("If you are in danger now, call 999", a `tel:999` button), then helpline cards with tap-to-call, then "In the first hour" (5 steps from 6.5 B5), then "Start privately" to `/app`.

## Strings (`key: bn / en`; Bangla is a draft for Raisa's read-through)
Figures keep their [n]. Names of laws, references and helpline numbers are the same text in both files.

**nav**
- `nav.highlights`: হাইলাইট / Highlights
- `nav.how`: কীভাবে কাজ করে / How it works
- `nav.law`: আইন / Law
- `nav.serves`: কার জন্য / Who it serves
- `nav.institutions`: প্রতিষ্ঠানের জন্য / Institutions
- `nav.faq`: প্রশ্নোত্তর / FAQ
- `nav.menu`: মেনু / Menu
- `nav.start`: গোপনে শুরু করুন / Start privately
- `nav.home`: DeepTrace হোম / DeepTrace home

**hero**
- `hero.overline`: বাংলাদেশে ছবি-ভিত্তিক নির্যাতনের শিকার মানুষের জন্য / For survivors of image-based abuse in Bangladesh
- `hero.title`: সুরক্ষিত করুন। প্রমাণ রাখুন। সাহায্য নিন। / Seal it. Prove it. Get help.
- `hero.decision`: সিদ্ধান্ত আপনার। / The decision is yours.
- `hero.sub`: ছবিটি আপনার ফোনেই থাকে। প্রমাণ সিল করুন, আইনে আপনার কী অধিকার আছে জানুন, আর আপনার সম্মতিতে সঠিক অফিসের কাছে পৌঁছান। / The picture stays on your phone. Seal the proof, understand what the law offers you, and reach the right office, with your consent. (proposal 1)
- `hero.see`: কীভাবে কাজ করে দেখুন / See how it works
- `hero.trust.noName`: নাম লাগে না / No name
- `hero.trust.noInstall`: কিছু ইনস্টল করতে হয় না / No install
- `hero.trust.free`: বিনামূল্যে / Free
- `hero.trust.bangla`: বাংলা / বাংলা
- `hero.artLabel`: নকশিকাঁথার সেলাইয়ের নকশা / Nakshi kantha stitch pattern

**highlights**
- `hl.title`: মূল কথাগুলো / Get the highlights
- `hl.more`: আরও জানুন / Learn more
- The 7 cards (`hl.<id>.title` and `hl.<id>.body`; the body is 2 lines):
  - **seal**: এখন সিল করুন, পরে সিদ্ধান্ত নিন / Seal now, decide later. Body: proof that survives deletion, with a time record, without uploading the picture (6.3).
  - **signals**: ইঙ্গিত, রায় নয় / Signals, not a verdict. Body: the best open-source detector scored AUC 0.58 on real-world media [23], so detection is only a secondary signal (15.3).
  - **spread**: ছড়ানোর মানচিত্র / Map the spread. Body: from one public link, see where it appeared and in what order (6.8).
  - **route**: সঠিক আইনি পথ / The right legal route. Body: a visible rules table; image abuse is never sent to mediation (R10) [7].
  - **before**: ছড়ানোর আগেই / Before it is shared. Body: threatening to publish is already an offence under CSA s.25 [3]; act while it is still a threat (6.5).
  - **followup**: যে ফলো-আপ ছেড়ে যায় না / Follow-up that does not drop you. Body: platform, then StopNCII, then PCSW, then the s.40 route (10.4).
  - **control**: নিয়ন্ত্রণ আপনার হাতে / You stay in control. Body: monitoring is off by default; you decide every step (6.7).

**numbers**
- `num.title`: কেন এটি জরুরি / Why this matters
- `num.report`: নারীদের মধ্যে মাত্র ৪৮.৫% জানেন সহিংসতার অভিযোগ কোথায় করতে হয় / Only 48.5% of women know where to report violence [1]
- `num.helpline`: ১২% নারী ১০৯ হেল্পলাইনের কথা জানেন / 12% know the 109 helpline [1]
- `num.tribunal`: ২০১৪-২০২২ সালে ঢাকা সাইবার ট্রাইব্যুনালে ২,১৪১টি মামলার মধ্যে ২১৩টিতে রায় (রায়, দণ্ড নয়) / 213 verdicts in 2,141 Dhaka Cyber Tribunal cases, 2014 to 2022 (verdicts, not convictions) [14]
- `num.pcsw`: ৬০,৮০৮ জন নারী PCSW-এর সহায়তা চেয়েছেন / 60,808 women approached PCSW [13]
- `num.zero`: ০টি অন্তরঙ্গ ছবি DeepTrace সংরক্ষণ করে, এটি আমাদের নকশার নিয়ম / 0 intimate images stored by DeepTrace: our design rule
- The digits are rendered with `num(n, lang)`. The JSON holds the sentences with a `{{n}}` placeholder, so Bangla gets Bangla digits.

**how**
- `how.title`: কীভাবে কাজ করে / How it works
- `how.preview`: স্ক্রিনের নমুনা / Screen preview
- `how.s1` to `how.s7`, from 6.2:
  - নিরাপদ প্রবেশ / Safe entry
  - কী ঘটছে / What is happening
  - ফোনেই সিল করুন / Seal on your phone
  - ইঙ্গিত / Signals
  - আপনার পরিকল্পনা / Your plan
  - প্যাক ও হস্তান্তর / Pack and hand-over
  - ফলো-আপ / Follow-up
  - Each has a one-line body (`how.sN.body`).

**spread**
- `spread.title`: ছড়ানো দেখুন / Watch the spread
- `spread.badge`: কাল্পনিক উদাহরণ / Fictional example
- `spread.body`, from 6.8: one public link → forwards and copies, in first-seen order.
- `spread.limit`: কোনো ক্রলিং নেই, ব্যাপক সংগ্রহ নেই, প্রাইভেট গ্রুপ নেই / No crawling, no bulk collection, no private groups
- `spread.edge.forward`: দেখা ফরোয়ার্ড / Observed forward
- `spread.edge.copy`: মিলে যাওয়া কপি / Matching copy
- `spread.edge.reported`: আপনার জানানো লিংক / Survivor-reported link
- `spread.earliest`: প্রথম দেখা / Earliest seen

**loop**
- `loop.title`: আবার ছড়ালে / If it comes back
- `loop.s1` to `loop.s6`: প্রতিরোধ, চেনা, মানচিত্র, নজর (শুধু আপনি চাইলে), সাড়া, এগিয়ে নেওয়া / Prevent, Recognise, Map, Watch (only if you choose), Respond, Escalate. Each has a body from spec 1.3.
- `loop.control`: নজরদারি শুরুতে বন্ধ থাকে; চালু করবেন কি না আপনি ঠিক করবেন / Monitoring is off by default; you decide whether to turn it on

**law**
- `law.title`: বাংলাদেশের আইনের ওপর দাঁড়িয়ে / Built on Bangladesh law
- `law.meaning`: আপনার জন্য এর অর্থ / What it means for you
- `law.disclaimer`: আইনি তথ্য, আইনি পরামর্শ নয় / Legal information, not legal advice
- The four cards (`law.<id>.name`, `.what`, `.means`):
  - **csa25** [3]
  - **csa40** [3]
  - **pca** [4], covering s.4 and s.8(2)
  - **ev65b** [5]
  - Their text comes from 9.1 and 9.5.

**promises**
- `promises.title`: আমাদের প্রতিশ্রুতি / Our promises
- `promises.p1` to `promises.p7`: the seven promises of 6.1, short form.

**serves**
- `serves.title`: কার জন্য / Who it serves
- `serves.<tab>.name`, `.gain`, `.story`:
  - survivors (the 4 personas' before and after, from 6.10)
  - families
  - police
  - legalaid
  - universities
  - factories
  - ngos
  - The "gain" text comes from 13.1.

**institutions**
- `inst.title`: প্রতিষ্ঠানের জন্য / For institutions
- `inst.model`: সার্ভাইভারদের জন্য বিনামূল্যে, খরচ দেয় প্রতিষ্ঠান / Free for survivors, paid by institutions (17.1)
- `inst.pilot`: বিশ্ববিদ্যালয়ের জন্য ৯০ দিনের বিনামূল্যের পাইলট / A free 90-day pilot for universities
- `inst.hypothesis`: অনুমান / Hypothesis
- `inst.university`: বিশ্ববিদ্যালয়: বছরে ১.৫ লাখ টাকা / University: Tk 1.5 lakh a year
- `inst.ngo`: এনজিও বা আইনি সহায়তা: বছরে ১.০ লাখ টাকা / NGO or legal aid: Tk 1.0 lakh a year
- `inst.rmg`: আরএমজি স্পনসর: বছরে ১০ লাখ টাকা / RMG sponsor: Tk 10 lakh a year
- `inst.breakeven`: ২টি আরএমজি প্রোগ্রাম, ৬টি বিশ্ববিদ্যালয় ও ৫টি এনজিও লাইসেন্সে বছরে ৩৪ লাখ টাকা, ব্রেক-ইভেন (লক্ষ্য, পূর্বাভাস নয়) / 2 RMG programmes, 6 universities and 5 NGO licences give Tk 34 lakh a year, break-even (a target, not a forecast) (18.7)
- `inst.request`: পাইলটের অনুরোধ করুন / Request a pilot
- `inst.never`: সার্ভাইভাররা কখনো টাকা দেন না; বিজ্ঞাপন নেই; তথ্য বিক্রি নেই / Survivors never pay; no advertising; no sale of data

**faq**
- `faq.title`: সাধারণ প্রশ্ন / Questions
- `faq.q1` to `faq.q8` and `.a1` to `.a8`:
  - Is it free?
  - Do you store my photos? (Q-A1)
  - Does it matter if it is fake? (9.2: "is it real" is legally secondary)
  - Can you remove content? (Q-A6)
  - What about Telegram? (Q-N5)
  - I am under 18 (Q-A9)
  - Who can see my case? (9.6)
  - Who built this? (the four builders, hackathon prototype)

**cta**
- `cta.title`: আপনাকে একা এটা করতে হবে না / You do not have to do this alone
- `cta.help`: এখনই সাহায্য নিন / Get help now

**footer**
- `footer.helplines`: হেল্পলাইন / Helplines
- Numbers:
  - `footer.h999`: জাতীয় জরুরি সেবা ৯৯৯ / National emergency 999
  - `footer.h109`: নারী ও শিশুদের জন্য ১০৯ / For women and children 109
  - `footer.h1098`: শিশু হেল্পলাইন ১০৯৮ / Child helpline 1098
  - `footer.pcsw`: PCSW
  - `footer.nlaso`: আইনি সহায়তা ১৬৬৯৯ / Legal aid 16699
  - Source [12]. `tel:` uses ASCII digits.
- `footer.presenter`: উপস্থাপক / Presenter
- `footer.prototype`: কাল্পনিক তথ্যসহ প্রোটোটাইপ, AI ও TGBV হ্যাকাথনের জন্য তৈরি (Share-Net, ঢাকা, ১৪ ডিসেম্বর ২০২৬) / Prototype with fictional data, built for the AI & TGBV Hackathon (Share-Net, Dhaka, 14 Dec 2026)
- `footer.team`: Mashfikuzzaman Taeen · Sara Binte Shafayet · Raisa Tabassum · Salwa Baki
- `footer.credits`: ছবির কৃতজ্ঞতা / Photo credits
- `footer.noPhotos`: সব চিত্র তৈরি করা SVG নকশা / All illustrations are generated SVG patterns
- `ref.1`, `ref.3`, `ref.4`, `ref.5`, `ref.7`, `ref.12`, `ref.13`, `ref.14`, `ref.23`: short reference labels from proposal 26.

**help**
- `help.title`: এখনই সাহায্য / Help now
- `help.danger`: এখনই বিপদে থাকলে ৯৯৯ নম্বরে ফোন করুন। / If you are in danger now, call 999. (Appendix C)
- `help.call`: ফোন করুন / Call
- `help.firstHour`: প্রথম এক ঘণ্টায় / In the first hour
- `help.f1` to `help.f5`, from 6.5 B5 and the sextortion mode:
  - টাকা দেবেন না, আর ছবি পাঠাবেন না / Do not pay and do not send more
  - চ্যাট রাখুন, উত্তর দেওয়া বন্ধ করুন / Keep the chat but stop replying
  - ব্লক করুন, মুছবেন না / Block, do not delete
  - প্ল্যাটফর্মের ভেতরে অ্যাকাউন্ট রিপোর্ট করুন / Report the account inside the platform
  - টাকা চলে গেলে বাংলাদেশ ব্যাংক ১৬২৩৬ / Bangladesh Bank 16236 if money has moved
- `help.start`: গোপনে নিজের রেকর্ড শুরু করুন / Start your private record

The full JSON is written at build time from this list. Any wording added there follows the same sources, and new strings are listed in `decisions.md`.

## Endpoints
None. `/` makes no API call.

## Tests
- **T-CREDITS** (Vitest).
- **T-I18N**: the existing core test checks that en and bn have the same keys.
- **Render test** (`home.test.tsx`):
  - All 13 sections render.
  - Every `data-figure` element has a `[n]` source next to it, except the design rule "0", which shows "design rule" instead.
  - The mailto link is `mailto:`.
  - The language toggle swaps the H1.
- **Playwright** `p1-salwa.spec.ts`, as listed above.
- **Lighthouse**: one run on the built app, mobile profile, numbers recorded in `progress.md`. If DevTools is not reachable from here, I run the Lighthouse in Playwright's Chromium only if it is already installed; I will not add a dependency.

## Risks
- **Bangla length:** headings run about 25% longer. Mitigation: wrapping layouts, no fixed heights on text, and checks at 360 px in bn.
- **Numbers and claims:** any slip there costs credibility. Every figure lives in `content.ts` with its [n], and the render test fails on a figure that has no source.
- **`countUp` and reveal in tests:** sections must be present before they animate in. Reveal only changes opacity and y, so the element is always in the DOM.
- **The nav's Exit on the public site** calls `quickExit`, which locks the vault, clears session storage and leaves. That is harmless on `/`.
- **The pilot address is a placeholder.** It is listed in `progress.md` under known issues, and the PR is blocked until you send the real address.
- **`gh` is not installed.** The PR is opened in the browser with the template.

## Order of work
1. `Section`, `Source`, `KanthaPattern`, the i18n skeleton, then `IndexPage` with the 13 empty sections plus the e2e section check. This gets the test green first.
2. Nav, Hero, Numbers, Footer. These are the jury's first impression and the sourced figures.
3. Highlights, HowItWorks, SpreadMiniMap, LoopSteps.
4. Law, Promises, ValueTabs, InstitutionOffer, FAQ and CTA.
5. `/help`.
6. T-CREDITS, the render test, the Playwright run, screenshots, Lighthouse.
7. Docs, `code-review` (low), `simplify`, `npm run check`, `npm run own`, the PR.

**13:00 checkpoint:** if steps 1 to 3 are not done, I apply the cut and tell you.

## What the 13:00 cut line drops
Already dropped by design today:
- The sticky stepper: HowItWorks uses the vertical timeline at every width.
- The image in the tabs panel.
- The carousel arrow buttons: swipe, drag and keyboard stay.

If time is short, the next things to simplify are:
- The hero's scale-on-load animation.
- The nav's shadow on scroll: it would always be solid.

## Verification
- `npm run check` on `p1/salwa` (ownership, ESLint, tsc, Vitest, pytest, `p1-salwa.spec.ts` at 390 and 1440 px), then `npm run own`, which must print `ownership OK for p1-salwa`.
- Screenshots in `docs/work/p1-salwa/img/`: `home-{390,1440}-{en,bn}.png` and `help-390-{en,bn}.png`. I read each one, checking for no overflow and that Bangla renders.
- I check by hand: every figure on the page next to its [n] in proposal sections 1, 3.2, 9.1, 13.1 and 18.7.
