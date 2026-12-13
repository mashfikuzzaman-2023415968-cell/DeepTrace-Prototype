# Unified Tracing & Exposure Intelligence (UTEI)

Branch `feat/unified-tracing-exposure-intelligence` (contract patch CP-16, slice `p8-taeen`). It is not merged into `main`.

**What it answers for a survivor:**
- where copies of a sealed picture were seen, across the sources DeepTrace is allowed to check;
- how each copy matched;
- whether each copy is still up;
- whether it came back;
- what to do next.

The screen is "Where it was seen" (`/app/exposure`) in the *Prove it* stage.

## 1. What it is, and what it is not

- **It is:**
  - a bounded check of an explicit list of approved sources, with live progress;
  - human review of every candidate;
  - a case graph (the Exposure Map);
  - a timeline that keeps three different times apart;
  - availability and removal tracking, recurrence detection, case analytics with denominators, and honest monitoring.
- **It is not internet-wide search.**
  - It never searches private chats, closed groups or faces.
  - It never logs into anything.
  - It never names who posted first. "Earliest observed" means the first time DeepTrace saw a copy, among the places the person confirmed.
- **Simulated sources always say so.** They carry the Simulated badge and the `demo_simulated` label. In this build every approved crawl domain is a local `.test` fixture.

## 2. How to demo it (about 3 minutes)

1. Run `npm run demo`, open http://localhost:8000/app, enter PIN `2468` (or load any scenario), then choose *Where it was seen*.
2. Tap **Open the demo case**. This opens `DEMO-UTEI-001`, which is rebuilt from scratch every time.
3. **Overview.**
   - 5 confirmed places, each figure shown with its denominator: "3 of 5 still up", "1 of 5 reported".
   - A "What needs attention" list.
4. **Find → Start the check.** Each source fills in live, using the server's real counters:
   - phases;
   - items looked at;
   - possible copies;
   - duplicates already known;
   - skipped items, each with its reason:
     - robots.txt;
     - an out-of-scope link;
     - a redirect that tries to leave the approved site;
   - sources not checked, with the reason (pending approval, Telegram live, Meta not configured).
5. **Review.** Accept one candidate, reject one, and mark one as unsure. An accepted copy also goes onto the existing case map, the registry and the custody log, so the evidence pack includes it.
6. **Map.** The structure is:
   - the fingerprint at the top;
   - one column per channel, page or site;
   - the places it contains below each column.

   Line styles and words explain each edge (see section 7). Tap a node to see every edge, with the server's stated basis. Full screen is available on a phone.
7. **Open details → Check again now.**
   - The old gallery post answers 404. It is shown as *Unavailable (removal not independently confirmed)*.
   - Page post 9003 is *Removed (confirmed by the platform)*.
   - Use the report status steps, and the button that opens the reporting guides.
8. **Demo: publish a simulated repost → Find → Start the check.** A new watermarked JPEG repost on an approved demo site is found by pHash and counts as recurrence. Telegram post 77, which had been unavailable, is *Came back after being unavailable*.
9. **Monitoring.** Consent (unticked), sources and duration are recorded. The screen says plainly that nothing runs in the background, and **Run the check now** starts the same scan.
10. **Demo: reset** (needs confirmation) deletes only the demo case.

## 3. Architecture (actual files)

### API: `apps/api/app/modules/exposure/` (auto-mounted at `/api/exposure`)

| File | Role |
|---|---|
| `config.py` | Versions (`sha256+phash-dct8x8/1`, `deepfake-v2-vit-b16-cls/1`, thresholds `t1-2026-12`), limits, demo and embedding flags |
| `db.py` | `exp_*` tables. No image bytes column anywhere. Unfinished scans are marked FAILED "INTERRUPTED" at start-up |
| `sources.py` | The source access policy registry, integration status, and UI labels |
| `policy.py` | `evaluate_source_access`: every scan decision is recorded in `exp_policy_decision`; display-only calls do not record |
| `adapters.py`, `net.py` | See the adapter table below |
| `matching.py` | Validates an image, computes fingerprints, and compares SHA-256, pHash and embedding |
| `scans.py` | Scan state machine; worker thread; per-source phases and counters; partial failure; suspends a source after 3 blocks |
| `domain.py` | Occurrences, dedupe, review, families, relationships, availability, recurrence, report status |
| `intel.py` | Graph, timeline, analytics, flags, coverage |
| `monitoring.py` | On-demand monitoring |
| `demo.py`, `fixture_site.py`, `platform_fixtures.py`, `images.py` | Seeded demo case and deterministic synthetic pictures |
| `router.py` | The endpoints listed in section 10 |

Adapters in `adapters.py` and `net.py`:
- the fixture collection;
- simulated platforms;
- an allowlisted crawler that obeys robots.txt;
- submitted URLs;
- Meta Graph (official endpoint, metadata only);
- a hardened fetcher with no redirect escape, the SSRF guard, and size and type limits.

### Web: `apps/web/src/modules/exposure/`

| File | Role |
|---|---|
| `lib/api.ts` | The client. Sends the case key as `Authorization: Bearer`; the key is kept in the encrypted vault in `case.ext.exposure` |
| `lib/mirror.ts` | Puts an accepted occurrence into the case through `getModuleApi('spread')` |
| `pages/ExposurePage.tsx` | The tabs |
| `pages/OccurrencePage.tsx` | One occurrence |
| `components/{Overview,Discover,ExposureMap,ExposureTimeline,Monitoring,Sources}.tsx` | One component per tab |

## 4. Access model (no accounts)

Creating an exposure case returns a random 256-bit **case key**. The server stores only its SHA-256.

- Every case object (scan, occurrence) is looked up through its own case, and the key is checked against that case. This prevents IDOR.
- A wrong or unknown key returns 404. A missing key returns 401.
- `DELETE /cases/{id}` removes everything the case holds.

## 5. Source policy (default deny)

A source is scanned only when **all** of these hold:
- it exists;
- it is enabled for this build;
- it is not `NOT_SUPPORTED`;
- it is `APPROVED` and not expired;
- its integration is ready;
- the operation is permitted;
- the case is not a minor case;
- it is not an external provider (Google runs only from its own consented flow).

| Source | Status in this build |
|---|---|
| Fixture collection | Demo, simulated, ready |
| Submitted URLs | Live, links you add, ready |
| Demo Telegram Alpha and Beta | Simulated. Embeddings are never used on Telegram content (enforced by the policy and again in the orchestrator) |
| Demo Facebook Page, Demo image repository | Simulated |
| Demo Public Website One, Approved Local Test Domain Two | Allowlisted crawler on local `.test` fixtures; robots.txt is obeyed |
| Demo Public Website Three | PENDING_REVIEW, so denied |
| Telegram live | Off: authorisation required |
| Meta Graph | Not configured without `META_APP_ID` and `META_ACCESS_TOKEN_SECRET_REF` |
| Meta Content Library | Research access required |
| Google Vision | Separate consent; not configured without `DEEPTRACE_GOOGLE_VISION_KEY` |
| WhatsApp, imo, Viber, private Telegram, login-only places | NOT_SUPPORTED |

## 6. Matching (thresholds unchanged)

| Method | Rule | Shown as |
|---|---|---|
| SHA-256 | equal | "The same file" |
| pHash | Hamming distance ≤ 10 of 64 | "Likely the same picture" |
| Embedding | ViT CLS cosine ≥ 0.61, from the existing analysis model | "Possibly an edited copy", described as an indicator, not proof |

No percentage is ever shown. Every candidate needs the person's decision: accept, reject or unsure. A rejected candidate cannot be accepted later (409).

## 7. Exposure Map edges

Edges never rely on colour alone; every edge has a word label.

| Line | Edge type |
|---|---|
| Solid | `exact_match` |
| Dashed | `phash_match` |
| Dash-dot | `embedding_candidate` |
| Solid with an arrow | `observed_forward` (only from the platform's own "forwarded from") |
| Dotted | `survivor_reported` |
| Thin | `source_membership` ("not a forwarding claim") |

Pending candidates are fainter and drawn with a dashed border, and can be hidden. Filters: by match method, and whether to show pending candidates. "Earliest observed" ties within 1 s are shown as a tie.

## 8. Availability and recurrence

| Observation | Status shown |
|---|---|
| 404 or 410 | `NOT_FOUND`, "Unavailable (removal not independently confirmed)" |
| The platform's own removed signal | `REMOVAL_CONFIRMED` (only this) |
| A login wall | `LOGIN_REQUIRED` |
| SSRF or policy refusals | Never counted as unavailability |

Recurrence comes in two types:
- **A:** a copy went from NOT_FOUND to ACCESSIBLE, so it is `REAPPEARED`.
- **B:** a new copy in the same family was accepted after a member of the family became unavailable.

Every check is stored in `exp_status_check`.

## 9. Analytics and monitoring

**Analytics:**
- Every share has its numerator and denominator. The value is null when the denominator is 0.
- Time-to-unavailable has an explicit basis.
- An experimental "exposure persistence" figure is labelled with its definition.
- A coverage note says there is no "internet coverage" percentage.

**Monitoring** runs in `on_demand` mode:
- `scheduler_running: false` and `next_scheduled_scan: null`;
- consent is recorded, and stopping withdraws it while keeping the evidence;
- the notification text is neutral, and nothing is pushed.

## 10. API (all under `/api/exposure`)

**Cases**
- `POST /cases`
- `GET` and `DELETE /cases/{id}`
- `/cases/{id}/fingerprints[/register]`

**Sources**
- `GET /sources[/{id}]`
- `/cases/{id}/coverage`
- `/cases/{id}/source-status`

**Scans**
- `POST /cases/{id}/scans`: returns 202; returns 409 `SCAN_RUNNING` when one is already running; limited to 6 a minute.
- `GET /cases/{id}/scans`
- `GET /scans/{id}[/sources]`
- `POST /scans/{id}/cancel`

**Review**
- `GET /cases/{id}/candidates?status=`
- `POST /candidates/{id}/accept|reject|mark-uncertain`

**Occurrences**
- `GET /occurrences/{id}`
- `POST /occurrences/{id}/check`
- `GET /occurrences/{id}/status-history`
- `POST /occurrences/{id}/split-family`
- `POST /occurrences/{id}/report-status`
- `POST /cases/{id}/links`

**Case views**
- `GET /cases/{id}/overview|graph|timeline|analytics`

**Monitoring**
- `/cases/{id}/monitoring` (GET), `enable`, `pause`, `resume`, `stop`, `run-now`

**Demo** (only in demo mode)
- `GET /demo/status`
- `POST /demo/seed`
- `POST /demo/reset` with `{"confirm":"RESET-DEMO"}`
- `POST /demo/publish-repost`

## 11. Privacy and safety

- **No picture bytes are stored anywhere.** A test scans the database file for PNG and JPEG signatures. Pictures fetched during a scan are compared in memory and then dropped.
- **Telegram content is never sent to embeddings or AI.**
- **The fetcher refuses:**
  - anything that is not https;
  - credentials in the URL;
  - ports other than 443;
  - private and local addresses;
  - any host that is not approved;
  - redirect escape;
  - content that is too large or of the wrong type.
- **Trade-off versus local-first:** to rescan and monitor, the server keeps case-scoped fingerprints and the URLs it found, never pictures. Deleting the case deletes them. The case key lives only in the phone's encrypted vault.
- **Minor cases** stop discovery (`MINOR_CASE`), and the screen sends the person to the child path.

## 12. Configuration (`apps/api/.env.example`)

| Variable | Effect |
|---|---|
| `DEEPTRACE_EXPOSURE_DEMO_MODE` | On by default only with the demo secret |
| `DEEPTRACE_EXPOSURE_EMBEDDING_ENABLED` | Turns the embedding comparison on or off |
| `META_APP_ID`, `META_ACCESS_TOKEN_SECRET_REF` | Meta Graph access. `META_ACCESS_TOKEN_SECRET_REF` holds the secret's *name*, never the token |
| `META_GRAPH_PAGE_IDS`, `META_GRAPH_API_VERSION` | Which Pages Meta Graph covers, and the API version |
| `DEEPTRACE_GOOGLE_VISION_KEY` | Enables Google Vision (its own consented flow) |

No secret is committed.

## 13. Feature status

| Feature | Status |
|---|---|
| Source policy registry and decisions log | Done |
| Fixture, simulated-platform, crawler and submitted-URL adapters | Done (simulated or local fixtures) |
| Meta Graph adapter | Built, metadata only. Not configured in this build |
| Telegram live | Disabled: needs authorisation |
| Google Vision inside scans | Not used. It stays in its own consented flow (CP-15) |
| Scans with live progress, cancel, partial failure | Done |
| Review, dedupe, families, split family | Done (split is API only) |
| Exposure Map, timeline, overview, sources, occurrence detail | Done |
| Availability, removal semantics, recurrence A and B | Done |
| Monitoring | On demand only. No background scheduler, by design |
| Hand-off to evidence pack and reporting guides | Accepted copies go through the spread module; "Prepare a report" opens `/app/reports` |
| Server text in Bangla | Basis and limitation sentences that come from the server are in English; every UI string is in Bangla and English |

## 14. Tests (13 Dec 2026)

| Suite | Result |
|---|---|
| `apps/api/tests/exposure/test_exposure.py` | 34 passed |
| Full backend suite | 251 passed |
| Web unit suite (vitest, including T-ROUTES and T-I18N) | 388 passed |
| `apps/web/e2e/p8-taeen.spec.ts` | Passes |
| Type check and lint | `tsc -b` clean; eslint clean; `npm run lint:spec` prints "lint OK" |

What the backend tests cover:
- matching;
- every policy denial;
- SSRF, redirect escape and size limits;
- crawler skips and idempotence;
- partial failure;
- the busy (409) case;
- the review state machine;
- 404 versus removal versus login;
- recurrence A and B;
- graph semantics and the earliest-observed rule;
- IDOR;
- no image bytes in the database;
- monitoring;
- demo reset and demo-off.

The e2e test covers:
- on a phone: the honest entry screen with no horizontal scroll;
- on desktop: demo case, live scan, review, map, detail and re-check, with only localhost requests and no image upload.
