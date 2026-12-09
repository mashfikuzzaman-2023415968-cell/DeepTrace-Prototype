# p4-salwa decisions

- **S6 seals a picture live.** S6 seeds only a link with no pHash, so without a sealed picture no watchlist exists and no alert can come. In the spec, Nabila seals the fictional `core/demo/img/s1-screenshot.png`. Its live pHash is `A_origin` (`shared/demo-hashes.json`: "a live seal of that picture"), which the simulated feed matches.
- **S6 gets 3 potential matches, not 1.** The feed's new post plus the two S1 group posts, which S6's case does not hold. The spec approves the `demo.dhaka.talk` post and checks that the other two stay pending: only her tap decides.
- **S6 approve writes 4 R16 items and no edge.** S6 has no map node to anchor a Matching copy edge, so there is no edge (the p2-salwa decision, kept by Salwa on 11 Dec). S1 (beat 7) still shows the edge.
- **Homepage screens are captured in Bangla** (the app's default) and shown in both languages. The alt text, in the page's language, says what each screen shows.
- **Screen 3 is the evidence screen.** The S1 picture is classified safe, so the app shows it small with "Hide picture", which is exactly "as the app shows it" (spec 6.3). It is an abstract landscape, nothing explicit.
- **The PhoneFrame grows** from `w-24` to `w-28 md:w-36`, and the frame now follows the screenshot's own 390:844 ratio instead of 9:16, so no screen is cropped.
- **Lighthouse** ran through the Lighthouse 12 CLI via `npx` (npx cache only, no dependency added; Salwa's instruction) with Playwright's Chromium, headless.
- **SEO scores are low by design:** `noindex`, no meta description and no robots.txt keep a survivor's tab neutral (spec 6.5). Not fixed.
- **Performance is held back by core:** no gzip on the demo server, and one 876 KB main bundle from eager module discovery. Neither is in my modules, so I drafted an issue for Taeen instead of fixing it.
