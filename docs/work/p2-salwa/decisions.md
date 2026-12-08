# p2-salwa decisions

- **Pilot email (carry-over): kept as the placeholder** (Salwa's decision, 9 Dec). No `P2: home` commit.
- **`gh` is not installed.** The PR is opened in the browser with a description prepared from the template (Salwa's decision).
- **Evidence-only mode lives in `case.ext.monitor`** (`{ mode: 'evidence_only' }`). `MonitoringSettings` has no mode field, and a contract patch was not needed.
- **Without a map anchor no edge is drawn.** The new node is always written. A Matching copy edge needs the earliest-seen node within `HAMMING_POSSIBLE` (spec 5.3). A case with no map yet (S5 before beat 3) gets the node, but no edge. S1, the demo case, always has the anchor.
- **Approve marks the alert approved first.** Adding the evidence fires `evidence:sealed`, and the legal module rebuilds the plan on that event. Approving first means the rebuilt plan sees no pending match, so R16 clears.
- **Opting in with no sealed picture creates no server watchlist.** There is nothing to match, so nothing is sent. Link watch still works.
- **Alerts are fetched once per visit to `/app/monitor` and right after opt-in.** There is no background polling and no push (FR-15.5). The content-free notice shows only when in-app notifications are on.
- **The feed shares URLs with S1's two group posts.** Those posts are dropped on the phone as already known, so only `feed_A_match` is offered on S1. That is the de-duplication rule of spec 5.3, made visible.
- **The decoy feed posts reuse `U_unrelated1` and `U_unrelated2`.** The lock file holds only these two decoy hashes, and every feed hash must come from it (never typed in).
- **The Hamming bands are mirrored in Python** (`HAMMING_LIKELY = 10`, `HAMMING_POSSIBLE = 14`), with a comment pointing to `core/hash/constants.ts`. `shared/` is frozen, so they cannot be imported from one place.
- **`until` allows one hour of clock slack** above 90 days, so a phone clock running slightly ahead does not turn a 90-day choice into an error.
- **The duration has no pre-selected choice.** Notifications start on Off, because Off is the default in proposal 6.7.
