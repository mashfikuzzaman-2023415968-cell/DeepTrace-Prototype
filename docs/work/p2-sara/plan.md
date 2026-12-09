# p2-sara plan: Re-posts and distribution map (Phase 2, Wednesday 9 December)

**Slice.** `p2-sara` on branch `p2/sara` (from `origin/main` after `phase-1`): web module `spread`, API `telegram`.
FR-5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 5.9. Demo **beat 3** (spec 5.3 "Beat 3 as data", 10.3). Authority: spec 8.2.
Written Tuesday 8 December, 23:40, before any code. **No code before this is approved.**

## 0. Decisions I need from you

1. **Port 5173 is taken by another project of yours** (`F:\KU\Decodify`, two Vite dev servers on 5173 and 5174).
   Our dev server falls back to 5176, but Playwright and `npm run check` use 5173 and would reuse *that* server and
   fail. **Please stop the Decodify dev servers while I run the e2e** (I will not touch another project's processes).
2. **When a link is "sealed" it is also put on the map.** The card has one primary action, "Seal this link and add it
   to the map": a link-only evidence item (custody `sealed`, no pixels), its map node, the edges its "forwarded from"
   gives, and an `observed` registry entry for a channel not seen before. One tap, as the demo needs.
3. **"This case's pHashes" means the survivor's own sealed pictures** (S5: `B_origin`), never the fixture posts'
   hashes. A case with no sealed picture gets "seal a screenshot first" instead of a lookup.
4. **"Mark as submitted"** sets the entry's `reportStatus` (`submitted`, `simulated: true`) and its label to
   `reported` (FR-14.2: "a report has been submitted"), never downgrading `officially_verified`.
5. **A link added by hand** (beat 3's Facebook page) becomes a `page` node (or `post` when the path is a post) with a
   Survivor-reported edge from the node chosen in "Where did you see it?" (default: the earliest seen), and an
   `observed` registry entry.
6. **Skills:** `deeptrace-ui` loaded; `frontend-design` and `ponytail` are not installed in this session; their rules
   are applied by hand (spec 0.4).

## 1. Skills loaded
`deeptrace-ui` (first; wins design conflicts). `frontend-design`, `ponytail`: not installed, applied by hand.
`code-review` (low), `simplify`, `security-review`: before the PR.

## 2. Files (all inside `p2-sara` paths, plus my own `seal` module for the carry-over)

**Carry-over (#19):** `modules/seal/pages/EvidenceIdPage.tsx` (any error but `LockedError` shows the existing missing
state) and `modules/seal/pages/EvidenceIdPage.test.tsx` (a load error shows it).

**API `apps/api/app/modules/telegram/`**
- `fixtures/channels.json`: the six posts of spec 5.3 (`demo_dhaka_gossip/412`, `demo_campus_talk/77`,
  `demo_city_updates/1305`, `demo_city_updates/1311`, `demo_night_feed/58`, `demo_night_feed/61`) with postedAt,
  views, forwardedFrom and the pHash **key** (`B_origin`, `B_copy1`...).
- `router.py`: `POST /resolve`, `POST /related`. Fixtures loaded once through `app.core.demo_hashes.resolve_phash`.
- `db.py`: creates nothing (nothing is stored). `__init__.py`: docstring.

**API tests `apps/api/tests/telegram/`:** `__init__.py` (empty), `test_telegram.py`.

**Web `apps/web/src/modules/spread/`**
- `module.ts`: hub tile "Where it has spread" (order 20). Routes unchanged.
- `i18n/en.json`, `i18n/bn.json`.
- `lib/clusters.ts`: group the case's sealed items by pHash within `HAMMING_LIKELY`; first and last seen; platforms.
- `lib/graph.ts` (pure): node ids, post nodes, Observed forward / Matching copy / Survivor-reported edges, the
  de-duplication rule, the earliest-seen node, the layout positions.
- `lib/spread.ts`: the flow through `api` and `caseStore` (resolve, seal and add, find related, add by hand), the
  child stop, and `case.ext.spread` (`nodePhash`, `ungrouped`).
- `lib/reports.ts`: report texts for Telegram and Facebook (Instagram and generic after the cut line).
- `pages/SpreadPage.tsx`, `pages/SpreadLinkPage.tsx`, `pages/SpreadMapPage.tsx`, `pages/ReportsPage.tsx`.
- `components/MapView.tsx` (the only file importing `@xyflow/react`, loaded with `React.lazy`), `components/MapNode.tsx`,
  `components/MapEdge.tsx`, `components/MapLegend.tsx`, `components/NodeSheet.tsx`, `components/PostCard.tsx`,
  `components/ChildStopToggle.tsx`.
- Tests: `lib/clusters.test.ts` (T-CLUSTER, on my `seal/fixtures/pairs.json`), `lib/graph.test.ts` (T-EDGES),
  `lib/spread.test.ts` (T-CHILDSTOP and the flow through the real store).

**e2e:** `apps/web/e2e/p2-sara.spec.ts`. **Docs:** `docs/work/p2-sara/{plan,decisions,progress}.md`, `img/`.

No `core/**`, config, lockfile or other module is touched; no new dependency (`@xyflow/react` 13.0.3 is installed and
pre-bundles cleanly with the app config, checked tonight).

## 3. Contracts and core functions used
- `contracts.ts`: `DistNode`, `DistEdge`, `EdgeLabel`, `EvidenceItem`, `RegistryEntry`, `ReportStatus`, `Platform`.
- `caseStore`: `getActiveCase`, `listEvidence`, `addEvidence` (custody `sealed`), `getGraph`, `upsertNodes`,
  `upsertEdges`, `listRegistry`, `upsertRegistry`, `getExt`/`setExt('spread')`.
- `core/hash`: `hamming`, `HAMMING_LIKELY` (10), `HAMMING_POSSIBLE` (14). `core/api.ts`: `api.post`.
- `core/state/ui`: `under18`, `setUnder18`, `toast`, `lang`. `core/ui`: PageHeader, Card, Button, Field, TextInput,
  ChoiceChips, Sheet, StatusBadge, SimulatedBadge, EvidenceLabel, EmptyState, Skeleton, Toggle, BottomActionBar,
  `num`, `date`, `time`.
- Server: `app.core.contracts` `TelegramResolveRequest`, `TelegramPost`, `TelegramRelatedRequest` (all
  `extra='forbid'`); `app.core.demo_hashes.resolve_phash`, `hamming`.

## 4. Screens (390 px first, then 1440 px)

**`/app/spread`** (FR-5.1, 5.2, 5.3). Header "Where it has spread", a line "Only what you sealed and the links you
added. We never crawl the web or search faces." Then the groups: each a card "Likely the same image · 3 copies" with
the items as rows (platform, account or link, first seen) and a "Not the same, take this one out" action per row
(ungroup, kept in `case.ext.spread`); under it a vertical timeline "First seen … · Last seen …" with platforms. Items
that match nothing are listed as "On their own". The honest limit: "Heavy crops and screenshots of a whole post may not
group." Three actions: "Add a public link" (primary, bottom bar), "See the map", "Prepare reports". Empty state with
text when nothing is sealed. 1440: groups in the 720 column, timeline beside each group.

**`/app/spread/link`** (FR-5.5, 5.9). Field "Public Telegram link" (`t.me/<channel>/<post>`), "Look it up". The card:
channel, post number, posted time, views, "Forwarded from …" when present, `SimulatedBadge` + "fictional channels".
Primary "Seal this link and add it to the map". Below, once a Telegram link is in the case: "Find related posts in
the channels linked to this case" with the list of those channels written out (so the person sees the anchor); the
result says how many new posts were added. A second block "A link you saw yourself" (any https link) with "Where did
you see it?" chips (nodes, default the earliest) adds a Survivor-reported link. The toggle "This involves someone
under 18" (off) is on this screen and on `/app/spread`; turning it on stops everything and opens `/app/child`.
Errors: bad shape → "Paste a link like t.me/channel/123"; unknown post → "We could not find this post in the
fictional channels"; offline → "No answer right now. Nothing was added."

**`/app/spread/map`** (FR-5.6). The map in a framed card (`@xyflow/react`, lazy, fit to view, pinch zoom, no
dragging). Nodes: a post or page card (platform icon, post number or page name, channel as subtitle, date). The
earliest observed post carries the ribbon "Earliest seen". Edges: Observed forward solid, Matching copy dashed with
"likely the same", Survivor-reported dotted; each edge has its text label, never colour alone. The legend is always
visible under the map. Tap a node: bottom sheet with link (as text), channel, posted, views, its edges, its registry
label (`EvidenceLabel`) and Simulated where it applies. Under the legend: "This map shows where the content was seen.
It never shows who created the image." and a list "In the order first seen" (the same nodes as text, for screen
readers and small screens). 1440: the map is taller; legend and list beside it.

**`/app/reports`** (FR-5.7). Tabs Telegram and Facebook (then Instagram and General after the cut line). Each: the
prepared text (the links of that platform from the map and the registry, what it shows, "I did not consent", no
names), "Copy text", the honest instruction ("Use Telegram's in-app report on each message, channel or bot" — the
proposal gives no Telegram address, so none is shown), and "Mark as submitted" with `SimulatedBadge`; the status
shown per entry. Nothing is sent by the app.

**Hub tile** "Where it has spread" / "See copies and where the link was shared".

## 5. Endpoints (spec 4.5)

| Method and path | Request | Response | Refuses |
|---|---|---|---|
| `POST /api/telegram/resolve` | `{url}` matching `^https://t\.me/[A-Za-z0-9_]{4,32}/\d+$` | `{channel, post, postedAt, views, forwardedFrom, phash, simulated: true}` | other host or shape 422; unknown post 404; extra field 422 |
| `POST /api/telegram/related` | `{phashes, channels}` | fixture posts **only in those channels** within Hamming 10 of any given pHash, each `simulated: true` | empty list 422; a pHash that is not 16 hex 422; a channel that is not a channel name 422; extra field (such as `image`) 422 |

Stateless, no table. Fixture hashes come from `shared/demo-hashes.lock.json` through `resolve_phash`.

## 6. Data I write (all through `caseStore`)
- Node ids are case-scoped: `<caseId>-tg-<channel>-<post>` and `<caseId>-link-<hash of the url>`, so a second paste
  never makes a second node. `kind` is `post` or `page`, never `channel`. Telegram nodes are `simulated: true`.
- `case.ext.spread = { nodePhash: { [nodeId]: hex }, ungrouped: [evidenceId] }`; a node linked to an evidence item
  (S1) uses that item's pHash.
- Registry entries: `{ username: channel, profileUrl: https://t.me/<channel>, postUrl, platform: 'telegram',
  incident: 'distribution', label: 'observed', evidenceIds, includeIn: [] }`, one per channel.

## 7. Strings (key: bn / en). Bangla is a draft for native review.

| key | bn | en |
|---|---|---|
| hub.title | কোথায় ছড়িয়েছে | Where it has spread |
| hub.body | কপি আর লিংক কোথায় শেয়ার হয়েছে, এক জায়গায় দেখুন। | See copies and where the link was shared. |
| spread.title | কোথায় ছড়িয়েছে | Where it has spread |
| spread.intro | শুধু আপনি যা সিল করেছেন আর যে লিংক দিয়েছেন। আমরা কখনো ইন্টারনেট খুঁজি না বা মুখ দিয়ে খুঁজি না। | Only what you sealed and the links you added. We never crawl the web or search faces. |
| spread.group | সম্ভবত একই ছবি · {{count}}টি কপি | Likely the same image · {{count}} copies |
| spread.alone | আলাদা | On their own |
| spread.ungroup | এটি এক নয়, আলাদা করুন | Not the same, take this out |
| spread.regroup | আবার একসাথে দেখান | Group it again |
| spread.firstSeen / lastSeen | প্রথম দেখা / শেষ দেখা | First seen / Last seen |
| spread.limit | খুব বেশি কাটা ছবি বা পুরো পোস্টের স্ক্রিনশট একসাথে নাও দেখাতে পারে। | Heavy crops and screenshots of a whole post may not group. |
| spread.empty / emptyBody | এখনো কিছু নেই / একটি ছবি সিল করুন বা একটি পাবলিক লিংক যোগ করুন। | Nothing here yet / Seal a picture or add a public link. |
| spread.addLink / seeMap / reports | পাবলিক লিংক যোগ করুন / ম্যাপ দেখুন / রিপোর্ট তৈরি করুন | Add a public link / See the map / Prepare reports |
| child.toggle / child.hint | এতে ১৮ বছরের কম বয়সী কেউ আছে / চালু করলে সব থেমে যাবে, কিছুই পাঠানো হবে না। | This involves someone under 18 / Turning this on stops everything; nothing is sent. |
| link.title | একটি পাবলিক লিংক যোগ করুন | Add a public link |
| link.field / hint | পাবলিক টেলিগ্রাম লিংক / যেমন t.me/channel/123। ব্যক্তিগত গ্রুপ নয়। | Public Telegram link / Like t.me/channel/123. Never a private group. |
| link.lookup | খুঁজে দেখুন | Look it up |
| link.badShape | এমন একটি লিংক দিন: t.me/channel/123 | Paste a link like t.me/channel/123 |
| link.notFound | কাল্পনিক চ্যানেলগুলোতে এই পোস্টটি পাওয়া যায়নি। | We could not find this post in the fictional channels. |
| link.offline | এখন উত্তর পাওয়া যায়নি। কিছুই যোগ হয়নি। | No answer right now. Nothing was added. |
| link.fictional | কাল্পনিক চ্যানেল | Fictional channels |
| link.posted / views / forwarded | পোস্ট হয়েছে / {{n}} বার দেখা হয়েছে / {{channel}} থেকে ফরোয়ার্ড করা | Posted / {{n}} views / Forwarded from {{channel}} |
| link.seal | লিংকটি সিল করে ম্যাপে যোগ করুন | Seal this link and add it to the map |
| link.added | সিল করা হয়েছে এবং ম্যাপে যোগ হয়েছে। | Sealed and added to the map. |
| link.related / relatedChannels | এই কেসের চ্যানেলগুলোতে সম্পর্কিত পোস্ট খুঁজুন / শুধু এই চ্যানেলগুলোতে: {{list}} | Find related posts in the channels linked to this case / Only in these channels: {{list}} |
| link.relatedNone / relatedAdded | নতুন কিছু পাওয়া যায়নি। / {{count}}টি নতুন পোস্ট ম্যাপে যোগ হয়েছে। | Nothing new was found. / {{count}} new posts added to the map. |
| link.needPicture | আগে একটি স্ক্রিনশট সিল করুন; শুধু তার ফিঙ্গারপ্রিন্ট পাঠানো হয়। | Seal a screenshot first; only its fingerprint is sent. |
| link.manual / manualField / where | নিজে দেখা একটি লিংক / লিংক / এটি কোথায় দেখেছেন? | A link you saw yourself / Link / Where did you see it? |
| link.manualAdd | ম্যাপে যোগ করুন | Add to the map |
| map.title | ছড়ানোর ম্যাপ | Map of the spread |
| map.earliest | প্রথম দেখা | Earliest seen |
| map.edge.observed_forward / matching_copy / survivor_reported | দেখা ফরোয়ার্ড / মিলে যাওয়া কপি / আপনার জানানো লিংক | Observed forward / Matching copy / Survivor-reported link |
| map.likely | সম্ভবত একই | likely the same |
| map.legend | চিহ্নের অর্থ | What the lines mean |
| map.note | এই ম্যাপ দেখায় কন্টেন্টটি কোথায় দেখা গেছে। কে ছবিটি বানিয়েছে, তা কখনো বলে না। | This map shows where the content was seen. It never claims who created the image. |
| map.order | প্রথম দেখার ক্রমে | In the order first seen |
| map.empty | এখনো ম্যাপে কিছু নেই। একটি পাবলিক লিংক যোগ করুন। | Nothing on the map yet. Add a public link. |
| sheet.link / channel / posted / views / edges / registry | লিংক / চ্যানেল / পোস্ট হয়েছে / দেখা / সংযোগ / তালিকায় অবস্থা | Link / Channel / Posted / Views / Connections / In your list |
| reports.title | রিপোর্ট তৈরি করুন | Prepare reports |
| reports.copy / copied | লেখাটি কপি করুন / কপি হয়েছে। | Copy text / Copied. |
| reports.submit / submitted | জমা দিয়েছি বলে চিহ্নিত করুন / জমা দেওয়া হয়েছে | Mark as submitted / Submitted |
| reports.telegramHow | প্রতিটি বার্তা, চ্যানেল বা বটে টেলিগ্রামের অ্যাপের ভেতরের রিপোর্ট ব্যবহার করুন। | Use Telegram's in-app report on each message, channel or bot. |
| reports.facebookHow | প্রতিটি পোস্টের "…" মেনু থেকে "রিপোর্ট" বেছে নিন। | On each post, open the "…" menu and choose "Report". |
| reports.none | এই প্ল্যাটফর্মের কোনো লিংক এখনো নেই। | No links on this platform yet. |
| reports.text.* | (the prepared text, bn and en; no names, no addresses, links listed) | |

## 8. Tests
| Test | Where | Proves |
|---|---|---|
| #19 | Vitest `seal/pages/EvidenceIdPage.test.tsx` | a load error (not `LockedError`) shows the missing state with Back |
| T-CLUSTER | `lib/clusters.test.ts` | with `seal/fixtures/pairs.json`: original, re-encode and light crop group; crop 90 % (12) and unrelated do not; ungroup takes one out; first/last seen |
| T-EDGES | `lib/graph.test.ts` | beat 3 as data gives exactly 5 nodes and 4 edges (`412→77`, `77→1305` observed_forward; `412→1311` matching_copy 6; `412→page` survivor_reported); related results already on the map are dropped; no `channel` node; the earliest seen is 412 |
| T-CHILDSTOP | `lib/spread.test.ts` | with under-18 set, resolve, related and add-by-hand throw before any request; the flow through the real store writes evidence, nodes, edges, one registry entry per channel |
| T-ANCHOR + API | pytest `tests/telegram/test_telegram.py` | resolve happy path, 422 shapes (other host, http, private `+` link, extra field), 404; related only in given channels, within 10; beat-3 flow never returns `demo_night_feed/58`; `image` field 422; empty lists 422; hashes equal the lock file; nothing stored |
| e2e | `e2e/p2-sara.spec.ts`, both projects | S5: three links, find related, Facebook by hand; 5 `map-node`, 4 `map-edge`, labels 2/1/1, 1311 present, night_feed/58 absent; legend visible; `assertOnlyLocalhost`; no horizontal scroll |

## 9. Risks
1. **Port 5173** held by another project (decision 1).
2. **A readable 5-node map on 390 px**: layered layout by first-seen depth, at most three nodes a row, labels split
   into post number and channel; checked by screenshot. The text list under the map is the fallback for any size.
3. **Three slices write the graph today** (me, monitoring's approve, the pack reads it): all through `caseStore`,
   node ids case-scoped, nothing assumes it owns all nodes.
4. **Registry screen is built today by Taeen**: I only write entries through `caseStore`; my tests read the store.
5. Bangla drafts need a native read.

## 10. Order of work
1. #19 carry-over with its test; commit.
2. Telegram API with fixtures and pytest (T-ANCHOR).
3. `lib/graph.ts`, `lib/clusters.ts`, `lib/spread.ts` with T-EDGES, T-CLUSTER, T-CHILDSTOP.
4. `/app/spread/link` (beat 3 flow) → 5. `/app/spread/map` → 6. `/app/spread` → 7. `/app/reports` (Telegram,
   Facebook) → 8. hub tile, e2e → 9. 13:00 checkpoint → Instagram/generic reports and timeline polish if on time →
   10. screenshots, `progress.md`, reviews, checks, PR by 16:30.

## 11. The 13:00 cut line drops
`/app/reports` beyond Telegram and Facebook (Instagram, generic); timeline polish (the timeline stays as plain rows).
