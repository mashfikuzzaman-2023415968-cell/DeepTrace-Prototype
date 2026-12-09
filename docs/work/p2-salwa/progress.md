# p2-salwa progress: Survivor-controlled monitoring (Wed 9 Dec 2026)

## Built
- **`/app/monitor`:**
  - Three mode cards: Manual (default, badged), Opt-in monitoring (Simulated) and Evidence only.
  - Opt-in sheet:
    - Sources: Link watch and Public feed (simulated). Nothing pre-ticked.
    - Duration: 7, 30 or 90 days. Nothing pre-selected.
    - Notifications: Off (default) or In-app only, with "Nothing on the lock screen. No push notifications."
    - The line "only fingerprints go to the server".
  - The active watch card: until when, the sources, Pause or Resume, and Stop. Stop opens a confirm dialog that says evidence stays, and the line "Stopping never deletes your sealed evidence" is always on the page.
  - The content-free notice "You have an update in Notes", plus a toast.
  - Potential matches (band chip and Simulated badge), with a "Reviewed" list.
  - The link-watch list: Still up, Removed or Unknown, with the checked time.
  - "Your controls", the 6.7 defaults table.
  - The honest limit line (Q-N2).
- **`/app/monitor/review/:alertId`:**
  - The URL, where, the time observed and the band, plus "a possible match, not proof".
  - What "Add to my case" will do, as four lines.
  - **Add to my case** or **Not mine**, then a done state with See the map, Your plan and Back.
  - Fails closed: without opt-in, or for an unknown or decided alert, it redirects to `/app/monitor`.
- **Logic (`lib/monitor.ts`):**
  - `startWatch` sends 16-hex pHashes only and fails closed.
  - `setPaused`.
  - `stop` sends the DELETE and writes only the monitoring settings.
  - `fetchAlerts` drops posts already in the case.
  - `approve` (R16) writes exactly: a link-only evidence item, an Observed registry entry, a map node, a `matching_copy` edge, custody `match_approved`, and the event `alert:approved`.
  - `dismiss` writes only the dismissal.
  - `checkLinks`.
- **Hub tile "Watch for copies / Off unless you turn it on"** (order 60). `api.getMode` for the privacy screen.
- **API `monitoring`:**
  - `POST /watch`: 16-hex only, at most 200, `until` in the future and at most 90 days ahead, otherwise 422.
  - `GET /alerts`: matches only for this watch's hashes, banded 10/14, `simulated: true`. Unknown or ended watch: 404, and an ended watch is deleted.
  - `DELETE /watch/{id}`: 204, or 404.
  - `POST /linkwatch`: at most 50 URLs, fixture statuses, stores and fetches nothing.
  - The table `monitoring_watch` holds hashes, sources and dates only.
  - `fixtures/feed.json` has 10 fictional posts whose keys are resolved through the lock file.

## Tests
- **Vitest `lib/monitor.test.ts` (9):** T-MON-OFF (4), T-MON-KEEP (2) and T-MON-APPROVE (3), all on the real encrypted store.
- **pytest `apps/api/tests/monitoring` (23):**
  - `until` over 90 days → 422.
  - Non-hex and unknown fields → 422.
  - Alerts only for the hashes sent (A gives A-family posts only, B gives `possibly_same`, a far hash gives nothing, link watch alone gives nothing).
  - Delete, then alerts → 404, and the row is gone.
  - An ended watch is deleted.
  - Columns are hashes, sources and dates only.
  - `linkwatch` with 51 URLs → 422.
- **Playwright `e2e/p2-salwa.spec.ts` (3 tests × 2 viewports = 6):**
  - S1: opt in → notice and exactly one alert → review → Add to my case → `getGraph()` has the new node and its `matching_copy` edge. `assertOnlyLocalhost` and `assertNoImageUpload` pass, and the watch body holds 16-hex hashes only.
  - The review route without opt-in redirects.
  - Stop asks, says evidence stays, and returns to Manual.

## Cut
Nothing. The cut line was not needed.

## Screenshots (`img/`, 390 and 1440 px, bn and en)
- `monitor-off-*`
- `optin-sheet-*`
- `monitor-on-*` (notice, active watch, alert, link watch)
- `review-*`
- `approved-*`

There is no horizontal scroll in any of them.

## Known issues
- **The "See the map" button goes to `/app/spread`.** Sara's map screen is built today; until her PR merges it may show a placeholder. The data is already in `caseStore`.
- **R16 ("review the match" in the plan) appears only when the legal plan is next rebuilt.** That happens on `triage:updated` or `evidence:sealed`, not when an alert arrives. It clears correctly on approve.
- **In English mode the LanguageToggle's "বাংলা" renders as boxes.** The Bangla font is not loaded while `html[lang=en]`. This is core, not mine; reported to Taeen.
- **Bangla is a draft** for Raisa's read-through.

## Hand-off note for Phase 3
- **p3-raisa (privacy):** the server holds a watchlist only while monitoring is on. Read `getModuleApi('monitor')?.getMode()`. To withdraw it, the monitor stop flow calls `DELETE /api/monitoring/watch/{watchId}` (`caseStore.getMonitoring().watchId`).
- **Raisa (legal):** if you want R16 to appear as soon as an alert arrives, also rebuild the plan on `monitoring:changed`, or ask for an `alert:new` event by contract patch.
- **p3-taeen (pack):** approved matches are `EvidenceItem`s with `source: 'monitoring'`, `kind: 'link'`, a pHash and no blob, plus an Observed registry entry with `includeIn: ['pcsw']`.
- **p3-salwa (demo):** the beat link is S1 then `/app/monitor`. The presenter flow is: Opt-in → Public feed (simulated) → any duration → In-app → Start → open the alert → Add to my case → See the map.

## Reviews and gate (final)
- **`code-review` (low):** one finding, "an empty `phashes` list breaks alerts". It is a false positive: the frozen contract has `min_length=1`, and pytest asserts the 422.
- **`simplify`:** applied.
  - One Stop dialog, owned by the page.
  - One alert list.
  - A shared `foundWhen` in `lib/format.ts`.
  - The review rows are data, and its BottomActionBar follows the seal-page layout.
  - Arrow keys move focus between the mode cards; Space or Enter picks, so an arrow never opens the sheet.
  - Alerts are stored in parallel.
  - Internal helpers are no longer exported.
  - Two unused strings are gone.
  - e2e asserts the single dialog role.
  - New pytest: the Python bands must equal `core/hash/constants.ts`.
- **`security-review` (monitoring API and client):** no findings. Every SQL statement is parameterised. Fixture paths are fixed. Only hashes are stored. Alerts are per watch with no pooling. Link watch fetches nothing. The monitor UI uses no raw HTML.
- **Wording:** the limit line said "Real sources". It now says "Other sources", so "real" never appears near a picture.
- **`npm run check`:** "check OK for p2-salwa": ownership, ESLint, tsc, Vitest, pytest, Playwright 14/14 (p1-salwa and p2-salwa, both viewports).
- **`npm run own`:** "ownership OK for p2-salwa".
