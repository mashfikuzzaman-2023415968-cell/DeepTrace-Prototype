# p2-salwa plan: Survivor-controlled monitoring (Phase 2, Wed 9 Dec 2026, branch `p2/salwa`)

## Context

Image abuse often comes back after the first takedown. Module C (proposal 6.7) lets the survivor choose to watch for it.
- Monitoring is off by default.
- The feed is simulated and labelled as such.
- Every potential match is reviewed, and it is added to the case only on the survivor's tap (rule R16).

This is the closing demo beat. The spec numbers it beat 7 (10.3); the Phase 2 prompt calls it beat 5. The flow is S1 → `/app/monitor` → opt in → "likely the same" alert → Add to my case → the spread map gains a node and a Matching copy edge.

Today `/app/monitor`, `/app/monitor/review/:alertId` and the `monitoring` API are placeholders.

Carry-over from Phase 1: the pilot email stays a placeholder (Salwa's decision), so there is no commit for it.

## Skills
- **`deeptrace-ui`**: loaded first; it wins any conflict.
- **`frontend-design` and `ponytail`**: not installed on this laptop. I follow them by hand (deliberate layout; smallest complete change).
- **Before the PR**: `code-review` (low), `simplify` and `security-review` (on the API).

## Files (all inside `p2-salwa` paths)

### Web, `apps/web/src/modules/monitor/`
- **`module.ts`**: routes unchanged. It adds:
  - a hub tile `{ order: 60, route: '/app/monitor', icon: 'Radar', titleKey: 'hub.title', bodyKey: 'hub.body' }`.
  - `api: { getMode }`, read-only, for the privacy screen.
- **`lib/monitor.ts`**: the logic, testable without React.
  - `getMode()` and `setMode(mode)`:
    - `manual` means `enabled: false`.
    - `opt_in` means `enabled: true`.
    - `evidence_only` means `enabled: false` plus `case.ext.monitor = { mode: 'evidence_only' }`.
  - `startWatch({ sources, days, notifications })`:
    - `listEvidence()` → the unique 16-hex `phash` values.
    - `POST /monitoring/watch` with `{ phashes, sources, until }` → `watchId`.
    - Then `setMonitoring({ enabled: true, sources, until, paused: false, notifications, watchId })`.
    - Fails closed: if the network is down, monitoring stays off and the screen says so.
  - `pause()` and `resume()`: flip `paused` (no network). While paused, alerts are not fetched.
  - `stop()`:
    - `DELETE /monitoring/watch/{id}`.
    - `setMonitoring` back to the defaults.
    - Never touches evidence, registry, nodes, edges or custody.
    - If the DELETE fails, monitoring is still switched off locally, and the screen says the server copy will expire on its own by `until`.
  - `fetchAlerts()`, only when enabled and not paused:
    - `GET /monitoring/alerts?watchId=`.
    - Drops any result whose URL is already an evidence URL or a node URL of this case (the same de-duplication rule as spec 5.3).
    - Drops alert ids it already has.
    - `upsertAlert` with `status: 'pending_review'` and `simulated: true`.
    - Returns the number of new alerts, so the page can show the in-app notice.
    - A 404 means the watch has expired or is unknown: turn monitoring off locally.
  - `approve(alertId)`, rule R16, only on the tap. It writes exactly five things:
    1. `addEvidence({ kind: 'link', phash: alert.phash, nsfw: 'not_run', source: 'monitoring', context: { url, platform, firstSeenAt: foundAt } })`. Link only, no blob.
    2. `upsertRegistry({ postUrl, platform, observedAt, incident: 'distribution', label: 'observed', evidenceIds: [ev.id], includeIn: ['pcsw'] })`.
    3. `upsertNodes([{ kind: 'post', label, url, firstSeenAt, evidenceId, registryId, simulated: true }])`.
    4. `upsertEdges([{ from: anchor, to: node, label: 'matching_copy', hamming }])`.
       - `anchor` is the earliest-seen node whose evidence pHash is within `HAMMING_POSSIBLE` of the alert (`core/hash` `hamming`), as in spec 5.3.
       - With no anchor node (a case with no map yet), the edge is skipped. That deviation goes in `decisions.md`.
    5. `appendCustody({ evidenceId, action: 'match_approved', detail: <alertId> })`.

    Then `upsertAlert({ ...a, status: 'approved' })` and emit `alert:approved { alertId, evidenceId }`.

    The order is chosen so the alert is approved before `evidence:sealed` makes the legal plan refresh, which then sees no pending match (R16 clears).
  - `dismiss(alertId)`: `upsertAlert({ status: 'dismissed' })` only.
  - `platformOf(url)`: the host mapped to `Platform` (`t.me` → telegram, `facebook.com` → facebook, and so on; otherwise `other`).
- **`pages/MonitorPage.tsx`**: `/app/monitor`. Keeps its default export.
- **`pages/MonitorReviewAlertIdPage.tsx`**: `/app/monitor/review/:alertId`. Keeps its default export.
- **`components/`**:
  - `ModeCards.tsx`
  - `OptInSheet.tsx` (sources, duration and notifications)
  - `ActiveWatch.tsx` (status, pause/resume/stop and the alert list)
  - `ControlsTable.tsx` (the 6.7 defaults, shown as "Your controls")
  - `LinkWatchList.tsx`
  - `UpdateNotice.tsx`
- **`i18n/en.json` and `i18n/bn.json`**: identical keys.
- **`lib/monitor.test.ts`**: T-MON-OFF, T-MON-KEEP, T-MON-APPROVE. It uses the real `caseStore` (pattern from `modules/seal/lib/seal.test.ts`) with `api` mocked by `vi.spyOn`.

### API, `apps/api/app/modules/monitoring/`
Reuses `app.core.contracts` `WatchRequest`, `WatchResponse`, `MonitoringAlert`, `LinkWatchRequest` and `LinkWatchResult` (all `extra='forbid'`), plus `app.core.demo_hashes` `resolve_phash` and `hamming`.
- **`db.py`**: the table `monitoring_watch(id TEXT PRIMARY KEY, phashes TEXT, sources TEXT, until TEXT, created TEXT)`. It holds hashes and sources only: no URLs, no case id, no IP.
- **`router.py`**:
  - **`POST /watch`**:
    - Every `phash` must be 16 lowercase hex, with at most 200 of them; otherwise 422.
    - `until` must parse, be in the future, and be at most 90 days plus one hour of clock slack ahead; otherwise 422.
    - Stores the row and returns `{ watchId: uuid4 }`.
  - **`GET /alerts?watchId=`**:
    - An unknown or expired watch gives 404, and an expired row is deleted then.
    - If `simulated_public_feed` is not among the sources, the answer is `[]`.
    - Otherwise each feed post is compared with **only the hashes stored for this watch**. The minimum Hamming distance gives the band:
      - up to 10: `likely_same`
      - 11 to 14: `possibly_same`
      - above 14: not returned
    - The constants mirror `core/hash/constants.ts`, with a comment; `shared/` is frozen.
    - Alert id is `watchId[:8] + '-' + post id` (stable). `foundAt` is the server time now. `simulated: true`.
  - **`DELETE /watch/{id}`**: 204, or 404 for an unknown id. The row is deleted; nothing else exists on the server.
  - **`POST /linkwatch`**:
    - More than 50 URLs gives 422 (already enforced by the contract's `max_length=50`).
    - Returns the status from `fixtures/linkwatch.json`, or `unknown` for any other URL.
    - Stores nothing and fetches nothing.
- **`fixtures/feed.json`**: 10 fictional public-style posts. Each stores a **key**, never a hex value.
  - `feed_A_match`: `https://facebook.com/groups/demo.dhaka.talk/posts/905`
  - `feed_B_possible`: `https://t.me/demo_city_updates/1402`
  - `A_copy1` and `A_copy2`: the same URLs as S1's two group posts. The client drops them as already known, which shows the de-duplication working.
  - `U_unrelated1` ×3 and `U_unrelated2` ×3: decoys, never returned.

  Only those two alert keys exist in the lock file, which is why the decoys repeat.
- **`fixtures/linkwatch.json`**:
  - S1 page post: `removed`.
  - The two S1 group posts: `live`.
  - S6 campus post: `live`.
  - Anything else: `unknown`.

### Tests and docs
- **`apps/api/tests/monitoring/test_monitoring.py`**:
  - `until` over 90 days → 422.
  - A non-hex pHash → 422, and an unknown field → 422.
  - Alerts only for the hashes sent: A_origin returns the feed A posts only; U-like or unrelated hashes return `[]`; `link_watch` only returns `[]`.
  - The `feed_B_possible` band is `possibly_same`.
  - `linkwatch` with 51 URLs → 422.
  - DELETE, then alerts → 404, and a second DELETE → 404.
  - Every feed key resolves through the lock file.
- **`apps/web/e2e/p2-salwa.spec.ts`**, on both projects, with `assertOnlyLocalhost` and `assertNoImageUpload`:
  1. Load S1 → `/app/monitor` → Manual is selected → opt in (Simulated public feed, 30 days, in-app) → the notice and the alert card appear → open the review → Add to my case → `caseStore.getGraph()`, read in the page, has the new node and a `matching_copy` edge from the S1 page node.
  2. A fresh S1, `/app/monitor/review/x` without opt-in → redirected to `/app/monitor`.
- **`docs/work/p2-salwa/`**:
  - `plan.md` (this file)
  - `decisions.md`
  - `progress.md`
  - `img/` with 390 and 1440 px screenshots in bn and en: monitor-off, monitor-on with an alert, review, link watch.

## Screens

**`/app/monitor`**
- **Layout**: `max-w-app` column, `PageHeader` with Back to `/app/home`. At 1440 px it is the same centred 720 px column as every `/app` screen.
- **Intro line**: "You choose whether DeepTrace watches. It is off unless you turn it on."
- **Mode cards**: three large radio cards (role `radiogroup`, 44 px or more, icons Hand, Radar and Archive).
  - **Manual · default**: badge "Default".
  - **Opt-in monitoring**: `SimulatedBadge`.
  - **Evidence only**.
- **Choosing Opt-in** opens a `Sheet`:
  - **Sources**: multi `ChoiceChips`, Link watch and Simulated public feed (with its badge). Nothing pre-ticked; Start is disabled until one is chosen.
  - **Duration**: 7, 30 or 90 days. 30 is not pre-selected: nothing on by default.
  - **Notifications**: Off (pre-selected, because off is the default per 6.7) or In-app only, with "Nothing on the lock screen".
  - **Buttons**: Start watching (primary) and Not now.
- **While on**, an `ActiveWatch` card shows:
  - The status: "Watching until 8 Jan", using `date()`, or "Paused".
  - Sources, with the Simulated badge.
  - Buttons: Pause or Resume (secondary) and Stop watching (danger outline). Stop opens a `Dialog`: "Stop watching? Stopping never deletes your sealed evidence." The same line also sits under the card permanently.
- **Update notice**: shown when new alerts arrived and notifications are in-app. It is content-free: "You have an update in Notes". It also shows a polite toast.
- **Potential matches**: a list of pending alerts. Each card shows the channel, `time()` and the band chip ("Likely the same image" or "Possibly the same image") with `SimulatedBadge`, and opens the review. Approved and dismissed alerts are listed under "Reviewed".
- **Link watch**: shown when that source is on, or on demand.
  - The button "Check my links" posts the case URLs.
  - Each URL row shows its status chip: Live (warn tone), Removed (success) or Unknown (neutral), with the checked-at time and the Simulated badge.
  - An empty state explains that there are no links in the case yet.
- **Your controls**: the 6.7 defaults table as a two-column list (Capability | Default).
- **Honest limit line**: "The prototype checks a simulated feed. Real sources only with partner access; private groups are out of reach."

**`/app/monitor/review/:alertId`**
- **Fail closed**: without opt-in, or with an unknown alert id, it redirects to `/app/monitor`.
- **Header**: "Potential match" with the Simulated badge.
- **Details card**: URL (wrapping, `break-all`), channel, time found and the band chip, plus "This is a possible match, not proof. You decide."
- **Explanation**: what Add to my case will do, as a list of four plain lines: save the link with no picture; add the account entry as "Observed"; add it to your spread map; record it in the custody log.
- **`BottomActionBar`**: **Add to my case** (primary) and **Not mine** (secondary).
- **After the tap**: a success state with "Added to your case" and links to the map (`/app/spread`) and the plan; or "Dismissed. Nothing was saved."

## Strings (draft `key: bn / en`; Bangla for Raisa's read-through)
- **Hub**
  - `hub.title`: কপি খুঁজে দেখা / Watch for copies
  - `hub.body`: শুরুতে বন্ধ। আপনি চাইলে চালু করবেন। / Off unless you turn it on.
- **Page**
  - `title`: নজরদারি / Monitoring
  - `intro`: DeepTrace নজর রাখবে কি না, আপনি ঠিক করবেন। আপনি চালু না করলে এটি বন্ধ থাকে। / You choose whether DeepTrace watches. It stays off unless you turn it on.
- **Modes**
  - `mode.manual.title`: নিজে দেখব / Manual
  - `mode.manual.body`: যখন চান অ্যাপ খুলে নতুন লিংক বা স্ক্রিনশট যোগ করুন। / Open the app when you want and add any new link or screenshot.
  - `mode.optin.title`: নজরদারি চালু / Opt-in monitoring
  - `mode.optin.body`: আপনার বেছে নেওয়া সময় পর্যন্ত মিল খোঁজা হবে; প্রতিটি সম্ভাব্য মিল আপনি দেখবেন। / For the time you choose, DeepTrace looks for potential matches; you review every one.
  - `mode.evidence.title`: শুধু প্রমাণ / Evidence only
  - `mode.evidence.body`: প্রমাণ সিল করা থাকবে; কোনো নজরদারি নেই, কোনো নোটিফিকেশন নেই। / Evidence stays sealed; no monitoring, no notifications.
  - `mode.default`: ডিফল্ট / Default
  - `mode.label`: নজরদারির ধরন / Monitoring mode
- **Opt-in sheet**
  - `optin.title`: কী দেখবেন, কতদিন / What to watch, and for how long
  - `optin.sources`: উৎস / Sources
  - `src.link_watch`: লিংক নজর: আপনার লিংকগুলো এখনো আছে কি না / Link watch: are your links still up
  - `src.simulated_public_feed`: পাবলিক ফিড (সিমুলেটেড) / Public feed (simulated)
  - `optin.duration`: কতদিন / How long
  - `days`: {{n}} দিন / {{n}} days
  - `optin.notify`: নোটিফিকেশন / Notifications
  - `notify.off`: বন্ধ / Off
  - `notify.in_app`: শুধু অ্যাপের ভেতরে / In-app only
  - `notify.lock`: লক স্ক্রিনে কিছু দেখাবে না / Nothing on the lock screen
  - `optin.start`: নজর শুরু করুন / Start watching
  - `optin.failed`: এখন শুরু করা গেল না। নজরদারি বন্ধই আছে। / Could not start now. Monitoring stays off.
- **Active watch**
  - `active.until`: {{date}} পর্যন্ত নজর চলছে / Watching until {{date}}
  - `active.paused`: থামানো আছে / Paused
  - `pause`: থামান / Pause
  - `resume`: আবার চালু করুন / Resume
  - `stop`: নজর বন্ধ করুন / Stop watching
  - `stop.confirm`: নজর বন্ধ করবেন? / Stop watching?
  - `keep`: নজর বন্ধ করলে আপনার সিল করা প্রমাণ কখনো মুছে যায় না। / Stopping never deletes your sealed evidence.
  - `stop.done`: নজর বন্ধ। সার্ভারের তালিকা মুছে ফেলা হয়েছে। / Stopped. The server's watch list was deleted.
  - `stop.offline`: নজর বন্ধ। সার্ভারের তালিকা নির্ধারিত তারিখে নিজে থেকেই মুছে যাবে। / Stopped. The server's list deletes itself by the end date.
- **Notice**
  - `notice`: Notes-এ আপনার জন্য একটি আপডেট আছে / You have an update in Notes
- **Alerts**
  - `alerts.title`: সম্ভাব্য মিল / Potential matches
  - `alerts.none`: এখনো কোনো সম্ভাব্য মিল নেই। / No potential matches yet.
  - `alerts.reviewed`: দেখা হয়েছে / Reviewed
  - `band.likely_same`: সম্ভবত একই ছবি / Likely the same image
  - `band.possibly_same`: হয়তো একই ছবি / Possibly the same image
  - `status.approved`: কেসে যোগ হয়েছে / Added to your case
  - `status.dismissed`: আমার নয় / Not mine
- **Review**
  - `review.title`: সম্ভাব্য মিল / Potential match
  - `review.url`: লিংক / Link
  - `review.channel`: কোথায় / Where
  - `review.found`: কখন দেখা গেছে / Time observed
  - `review.similarity`: মিলের মাত্রা / Similarity
  - `review.notProof`: এটি একটি সম্ভাব্য মিল, প্রমাণ নয়। সিদ্ধান্ত আপনার। / This is a possible match, not proof. The decision is yours.
  - `review.willDo`: "কেসে যোগ করুন" চাপলে: / If you tap "Add to my case":
  - `review.do1`: লিংকটি সিল হবে, কোনো ছবি ছাড়া / The link is sealed, with no picture
  - `review.do2`: অ্যাকাউন্ট তালিকায় "দেখা গেছে" হিসেবে যোগ হবে / It is added to the account list as "Observed"
  - `review.do3`: আপনার ছড়ানোর মানচিত্রে যোগ হবে / It is added to your spread map
  - `review.do4`: হেফাজতের লগে লেখা থাকবে / It is recorded in the custody log
  - `review.add`: আমার কেসে যোগ করুন / Add to my case
  - `review.notMine`: এটি আমার নয় / Not mine
  - `review.added`: আপনার কেসে যোগ হয়েছে / Added to your case
  - `review.dismissed`: সরিয়ে রাখা হয়েছে। কিছুই সংরক্ষণ হয়নি। / Dismissed. Nothing was saved.
  - `review.toMap`: মানচিত্র দেখুন / See the map
  - `review.toPlan`: আপনার পরিকল্পনা / Your plan
- **Link watch**
  - `links.title`: লিংক নজর / Link watch
  - `links.check`: আমার লিংকগুলো দেখুন / Check my links
  - `links.empty`: কেসে এখনো কোনো লিংক নেই। / No links in your case yet.
  - `links.live`: এখনো আছে / Still up
  - `links.removed`: সরানো হয়েছে / Removed
  - `links.unknown`: জানা যায়নি / Unknown
  - `links.checked`: দেখা হয়েছে {{time}} / Checked {{time}}
  - `links.note`: শুধু অবস্থা দেখা হয়; কোনো কনটেন্ট নামানো হয় না। / Status only; no content is downloaded.
- **Your controls**
  - `controls.title`: আপনার নিয়ন্ত্রণ / Your controls
  - `controls.capability`: বিষয় / Capability
  - `controls.default`: শুরুতে / Default
  - Rows `controls.r1..r7`, the 6.7 table:
    - প্রমাণ সংরক্ষণ / Evidence preservation → আপনি শুরু করলে / Survivor-initiated
    - ফোনে এনক্রিপ্টেড প্রমাণ / Local encrypted evidence store → শুধু আপনি সিল করলে / Only when you seal
    - ব্যাকগ্রাউন্ড নজরদারি / Background monitoring → বন্ধ / Off
    - নোটিফিকেশন / Notifications → বন্ধ / Off
    - কেসে মিল যোগ করা / Adding a match to the case → আপনার দেখা ও অনুমতি লাগে / Needs your review and approval
    - প্ল্যাটফর্ম ও আইনি রিপোর্ট / Platform and legal reporting → আপনার নিয়ন্ত্রণে / You control it
    - নজরদারির সময়কাল / Monitoring duration → আপনি বেছে নেন / You choose
- **Limit**
  - `limit`: প্রোটোটাইপে একটি সিমুলেটেড ফিড দেখা হয়। আসল উৎস শুধু অংশীদারের অনুমতিতে; প্রাইভেট গ্রুপ দেখা সম্ভব নয়। / The prototype checks a simulated feed. Real sources only with partner access; private groups are out of reach. (Q-N2)
- Shared words (Back, Not now, Cancel) come from the `core` namespace.

## Contracts and core used
- **Store and events**: `caseStore` (`getMonitoring`, `setMonitoring`, `upsertAlert`, `listAlerts`, `listEvidence`, `addEvidence`, `appendCustody`, `upsertRegistry`, `upsertNodes`, `upsertEdges`, `getGraph`, `getExt`, `setExt`) and `bus` (`alert:approved`; `monitoring:changed` is emitted by `setMonitoring`).
- **Network and hashing**: `api` (`post`, `get`, `del`: JSON only, at most 64 KB) and `core/hash` (`hamming`, `HAMMING_LIKELY`, `HAMMING_POSSIBLE`).
- **UI**: `core/ui` (`PageHeader`, `Card`, `Sheet`, `Dialog`, `ChoiceChips`, `Button`, `BottomActionBar`, `StatusBadge`, `SimulatedBadge`, `EmptyState`, `date`, `time`, `num`) and `useUi().toast`.
- **No contract patch needed**: the Evidence-only mode lives in `case.ext.monitor`.

## Tests
- **Vitest** (`lib/monitor.test.ts`, real store, `api` spied):
  - **T-MON-OFF**: a new case has `enabled: false`, `notifications: 'off'`, no sources and mode `manual`. `fetchAlerts` makes no call while off.
  - **T-MON-KEEP**: seal 2 items, opt in, then stop. Evidence, custody, registry and graph are byte-for-byte unchanged, DELETE was called, and the settings are back to the defaults.
  - **T-MON-APPROVE**:
    - Approve writes exactly 1 evidence item (`kind: 'link'`, `source: 'monitoring'`, no `blobId`), 1 registry entry (`observed`), 1 node, 1 `matching_copy` edge and 1 `match_approved` custody entry.
    - The alert ends `approved` and `alert:approved` is emitted.
    - Not mine writes none of these, and the alert ends `dismissed`.
  - Only hex pHashes go into `POST /watch` (and never a `blobId`).
- **pytest**: as listed above.
- **Playwright**: as listed above.

## Risks
- **Sara's `/app/spread` map is built today too.** I test through `caseStore.getGraph()` only.
  - The "See the map" link goes to `/app/spread`, which may still be a placeholder until her PR merges.
- **The legal plan rebuilds only on `triage:updated` and `evidence:sealed`.** So R16 ("Review the potential match") appears only on the next rebuild after alerts arrive, and clears on approve (via `evidence:sealed`).
  - Hand-off note for Raisa: also listen to `monitoring:changed` (or a future alert event). Not my module, so no change from me.
- **A case without a map (no anchor node).** The node is still written, but no edge. This is noted in `decisions.md`.
  - S1, the demo case, has the anchor.
- **Clock and `until`.** The server allows one hour of slack; the client sends `now + days`.
- **The network can drop.**
  - Start fails closed: monitoring stays off.
  - Stop always turns monitoring off locally.

## Order of work
1. API: fixtures, db, router, pytest.
2. `lib/monitor.ts` and the Vitest tests.
3. `/app/monitor` (modes, opt-in sheet, active watch, alerts, notice, controls).
4. The review page.
5. Link watch list (the first thing cut).
6. Hub tile, e2e, screenshots.
7. Docs, `code-review`, `simplify`, `security-review`, check, own, commit, PR text.

## 13:00 cut line
If steps 1 to 3 are not done by 13:00:
- Drop the link-watch list; the API endpoint stays.
- Offer 7 and 30 days only.

The settings screen and the alert flow are never cut.

## Verification
- `npm run check` on `p2/salwa`: ownership, ESLint, tsc, Vitest, pytest, `p2-salwa.spec.ts` on both projects.
- `npm run own` must print `ownership OK for p2-salwa`.
- Screenshots at 390 and 1440 px in bn and en, each one looked at.
- By hand:
  - Network panel: the POST body holds only 16-hex hashes.
  - Stop: the DB row is gone (pytest checks this).
