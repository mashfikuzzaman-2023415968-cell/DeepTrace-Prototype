# p3-sara: progress, Thursday 10 December 2026

Slice "Hand-over and partner inbox": module `partner` and API `referral` (FR-8.2, 8.3, 8.4, 10.1; proposal 10.2,
10.5, 10.6). The carry-over (registry validation in `spread`) was done first.

## Done
- **Carry-over (spread)**: every registry write goes through `lib/registryWrite.ts`, which calls the registry's
  `validateEntry` and fails closed if that function is missing. Test: an entry with an unknown key is not saved by
  "Mark as submitted".
- **API `referral`**: the 7 routes of spec 4.5 plus `POST /partner/handovers/{id}/not-usable`. Rules:
  - extra fields → 422; 404 unknown or withdrawn; 409 already answered; 410 expired;
  - ids and tokens from `secrets.token_urlsafe(24)`;
  - the summary is stored as JSON text only, with no data URL;
  - DELETE really deletes the row;
  - expiry empties the case text (D-P6).

  41 pytest tests, including 80 parallel polls (D-P8).
- **Web logic** (`lib/handover.ts`, `lib/partner.ts`):
  - the survivor side: send, live status, withdraw;
  - the partner side: inbox, hand-over by token, acknowledge, not usable, outcome row.

  13 Vitest tests (T-HANDOVER): the exact POST body, the summary equal to `buildPackSummary`, the ack saved, withdraw,
  under 18 sends nothing, `isoWeek` and `institutionFor`.
- **Screens**:
  - `/app/handover`:
    - recipient, what they will and will NOT receive, link expiry, consent off by default, Send and Not now;
    - the card shows the link with Copy, live status (polls every 4 s and on focus), the ack with the Simulated
      badge, "Simulate no reply" and Withdraw.
  - `/partner`: the dark inbox.
  - `/partner/h/:token`: the summary with no picture; Acknowledge, "Pack not usable" and Record outcome.
  - The hub tile "Send to someone who can help" (order 50).
  - All strings in bn and en (146 keys each).
- **e2e** `e2e/p3-sara.spec.ts`, mobile and desktop:
  - S1 → PCSW, 72 h, consent → Send;
  - a second tab acknowledges, and the first tab shows the ack in under 30 s;
  - Withdraw → the partner page says the hand-over no longer exists;
  - `assertNoImageUpload` and `assertOnlyLocalhost` on both tabs; no img, video or canvas on the partner page.

## Screenshots (`img/`, 390 and 1440 px, bn and en, 48 files)
consent-empty, consent-ready, sent-waiting, sent-acked, no-reply, withdraw-dialog, sent-withdrawn, partner-inbox,
partner-handover, partner-acked, partner-not-usable-reasons, partner-gone.

## Reviews
- `/code-review low`: the partner calls now turn a thrown request into "offline"; `isoWeek` uses local time.
- `/simplify`: applied; what was skipped and why is in the commit message.
- `/security-review`: no finding at high confidence. The missing partner login and the exposed id are noted in D-P5.

## For Taeen (core)
Core `get_db` breaks under concurrent requests (D-P8): it can fail with sqlite "objects created in a thread" (a 500),
and its teardown commit can stall the audit middleware for up to 5 s. `referral` works around it with its own
connection per endpoint. `monitoring` still uses `get_db`, so the real fix belongs in core.

## Hand-off note
- Partner pages read only the API, never IndexedDB.
- Expired hand-overs keep a stub row with the text emptied; withdrawn ones are deleted.
- A pilot needs a partner login, actions routed by token, and outcomes tied to a hand-over (D-P5, D-P10).
