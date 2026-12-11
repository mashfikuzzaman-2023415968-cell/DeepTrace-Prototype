# DeepTrace: one-page architecture (print on A4)

Local-first, hash-first, server-light (proposal 14.1). Original images never leave the survivor's phone.

```
 SURVIVOR'S PHONE (browser app, no install: React + TypeScript + Tailwind)
 ┌──────────────────────────────────────────────────────────────────────────┐
 │ Bangla / English · Exit button and Esc twice · PIN lock, 2-minute auto-lock │
 │ Picture ─► on-device nudity check (NSFWJS, self-hosted) ─► blurred          │
 │         ─► SHA-256 (Web Crypto) + pHash ─► ENCRYPTED IndexedDB (AES-GCM)   │
 │ Signals (metadata, recompression, C2PA marker) ─► 3 states, never a verdict │
 │ Spread map (pHash distance) · Evidence pack (print to PDF on the phone)    │
 │ ORIGINAL IMAGES NEVER LEAVE THIS BOX                                       │
 └───────────────▲───────────────────────────────┬──────────────────────────┘
       hash-only │ receipt                        │ consented hand-over: JSON only, 64 KB max
                 │                                ▼ (no pixels)
 ┌───────────────┴────────────────────────────────────────────────────────────┐
 │ API (FastAPI, Python)                                                       │
 │ · Receipt (hash + server time)          · Rules R1-R16 (routing plan)       │
 │ · Hand-over (partner inbox, withdraw)   · Outcomes and check-ins            │
 │ · Directory (helplines, hand-checked)   · Audit log (no case content)       │
 │ Database: metadata only; NO image column                                    │
 └───────────────┬────────────────────────────────────────────────────────────┘
                 ▼
 PARTNER SIDE (web): caseworker inbox · anonymised dashboard (no group under 10)
 EXTERNAL (links only): StopNCII, Take It Down, platform report forms
```

**AD-1: no server-side AI on intimate images.** Re-post grouping uses pHash on the device. Server-side embeddings
would mean uploading intimate pixels, which contradicts the privacy promise and PCA s.4 [4].

## What the prototype does differently from the proposal (say this if asked)

| Proposal (14.1) | Prototype on Monday | Why |
|---|---|---|
| PostgreSQL | SQLite | One laptop, offline demo; same metadata-only schema |
| Pack PDF built on the server (ReportLab) | Printed to PDF in the browser | Nothing leaves the phone, not even metadata for the pack |
| Hosted in Bangladesh or an equivalent jurisdiction | Runs on localhost | Prototype; hosting is part of the pilot plan |
| Partner workbench with login | Partner inbox without login | Fictional data only; a login is required before any pilot |
| Live Telegram lookup, partner replies, monitoring | Simulated, with the Simulated badge | No real accounts or people are contacted |
