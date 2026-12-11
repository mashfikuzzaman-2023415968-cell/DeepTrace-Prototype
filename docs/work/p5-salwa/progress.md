# p5-salwa progress (Fri 11 Dec)

Done by Taeen with Claude on Salwa's behalf (she could not run Phase 5 herself).

## Done
- **#41 (must):** the brand "DeepTrace" removed from 3 monitor strings inside `/app` (bn and en), wording from the issue.
- **#45 (must), beat 7 alert:** the S1 seed keeps monitoring off (nothing on by default), so `/app/monitor` had no alert.
  The beat 7 "then" step now has `optIn: true`: the launcher turns on the simulated feed for 90 days through the
  monitor module's `api.startWatch` (as if she opted in three months ago), and the page's own visit poll finds one
  potential match. Checked from `/demo` on both viewports: one alert, and it opens its review.
- **`e2e/responsive.spec.ts`:** all 43 routes, both languages, at 360, 390, 430, 768, 1440 px (mobile project only,
  widths set explicitly), reduced motion so screens are measured settled. Green. It found one overflow, now fixed in CP-10:
  `/app/evidence/:id` (issue #47, seal, Sara): 420 px wide in English and 459 px in Bangla at 360 and 390.
- **axe** on the main screen of every module (17 screens), both languages, both viewports: no serious or critical
  violations. (Run with reduced motion: mid-fade text on the homepage otherwise reads as low contrast.)
- **Visual pass:** 58 screenshots in `img/` (main screens, 390 and 1440, bn and en, plus the laptop guide), looked at
  on contact sheets. Nothing broken found beyond #47.

## Not done (people)
- Pilot email: still the placeholder in `home/contact.ts`; needs the real address from Taeen.
- The spoken, timed 7-beat run: a person presents and another times it, twice. Not estimated here.
- Review of Taeen's PR #36 changes to home and demo: Salwa should look and say if she would change anything.
- Optional 5-slide deck: skipped.
