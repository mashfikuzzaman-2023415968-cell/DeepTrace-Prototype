# p2-sara: progress, Wednesday 9 December 2026

Slice "Re-posts and distribution map": module `spread` and API `telegram` (FR-5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 5.9),
demo beat 3. Carry-over #19 fixed first.

## Done
- **#19** (seal): the evidence detail shows the missing state on any load error except a locked vault; 2 tests.
- **API `telegram`**: `POST /api/telegram/resolve` and `POST /api/telegram/related` on the 6 fictional posts of spec
  5.3, with pHashes taken from the lock file. Related searches only the given channels within Hamming 10. Nothing is
  stored. 25 pytest tests, including T-ANCHOR (`demo_night_feed/58` never returned) and the 415 image guard.
- **Web logic** (`lib/`): the graph (edges, no duplicates, earliest seen, rows), re-post groups, the flow through
  `core/api.ts` and `caseStore`, reports. 23 Vitest tests: T-EDGES, T-CLUSTER, T-CHILDSTOP, beat 3 exactly,
  reports.
- **Screens**, each with the under-18 stop:
  - `/app/spread/link`: look up a link, seal it onto the map, find related, add a link seen by hand.
  - `/app/spread/map`: the lazy xyflow map, the legend always visible, a sheet per node, the first-seen list.
  - `/app/spread`: groups with take-out and put-back, first and last seen, platforms, the limit note.
  - `/app/reports`: per-platform links, the text to copy, how to report there, "Mark as submitted" (Simulated).
  - The hub tile "Where it has spread".
- **e2e** `e2e/p2-sara.spec.ts`, mobile and desktop:
  - beat 3 gives exactly 5 nodes and 4 edges, with the labels 2 / 1 / 1;
  - 1311 is present and night_feed/58 absent;
  - every node lies inside the 390 px width;
  - no horizontal scroll; only localhost.
  It passes from a cold Vite cache.

## Acceptance
The beat-3 map (5 nodes, 4 labelled edges, legend) fits a 390 px phone at full scale: no zooming, no node outside the
screen (checked in the e2e and in `img/map-390-*.png`).

## Screenshots (`img/`, 390 and 1440 px, bn and en)
| Screen | Files |
|---|---|
| Link: empty, a looked-up post, all done | `link-empty-*`, `link-post-*`, `link-done-*` |
| Map, and a node's sheet | `map-*`, `map-sheet-*` |
| Where it has spread (S5 alone, then with a group) | `spread-*`, `spread-group-*` |
| Reports: Telegram, and Facebook marked submitted | `reports-telegram-*`, `reports-facebook-submitted-*` |

These are full-page captures. The fixed bottom action bar and the sticky top bar are drawn where the viewport ended,
so they cover a strip of content in the long captures; on a phone they stay at the screen's edges.
`spread-group-*` adds one fictional sealed fingerprint (`B_copy1`) in the screenshot script only, to show a group.

## Not done / notes
- axe was not run this phase: `@axe-core/playwright` is not installed and no dependency may be added. Checked by hand
  instead: every control has a visible name, there are no colour-only meanings (lines carry words), targets are at
  least 44 px, and the heading order is correct.
- The 13:00 cut items (reports beyond Telegram and Facebook; timeline polish) were not cut. Instagram and "other" tabs
  appear when the case has such links.
