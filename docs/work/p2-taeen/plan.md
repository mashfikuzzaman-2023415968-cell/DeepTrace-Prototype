# p2-taeen plan: Signals and account registry (spec 8.2)

Skills: deeptrace-ui, frontend-design, ponytail (full). Contracts: `SignalResult`, `EvidenceItem`, `RegistryEntry`, `RegistryLabel`, `IncidentType`, `PackVariant`; `caseStore.listEvidence/getBlob/updateEvidence/appendCustody/upsertRegistry/listRegistry/removeRegistry`; `core/crypto.sha256Hex`.

## signals (`/app/signals/:id`, FR-4.1 to 4.4, 4.6)
- `lib/analyse.ts` (pure, bytes in): format by magic bytes; not JPEG/PNG/WebP/GIF or not decodable → `cannot_assess`. JPEG only: `exif_stripped` (no APP1 Exif) and `recompressed` (quality from the luminance DQT, libjpeg scaling, < 85) count; PNG/WebP/GIF count nothing. Byte scan for `jumb`/`c2pa` adds `provenance_marker_found` or `no_provenance_marker`, never counted. 0 → `no_indicators`, 1 → band low, 2 → band medium.
- Picture bytes: the seal module stores the picture only for `safe` items. Without a stored picture the screen asks for the same file again, checks its SHA-256 against the sealed fingerprint, analyses it in memory and stores nothing of it.
- Screen per proposal 15.3: "Signals (not a verdict)", headline (3 states), reasons in plain words, "manifest not read" line, disclaimer → `/app/law/csa-25`, "Include this in my pack" off by default, "Ask an expert to review" sheet with Simulated badge. Saves `SignalResult` (`updateEvidence`) and custody `signal_run`. Never a percentage or score.

## registry (`/app/registry`, `/app/registry/edit/:id?`, FR-14.1 to 14.5)
- List grouped by platform: identity (username or link), label chip, incident, evidence count, report status, include toggles PCSW / lawyer; permanent note "Private to this case...". Empty state with Add.
- Edit: username, profile link, post link, platform, time, incident, label (radio, exactly one, none preselected), authority reference required for Officially verified, link sealed evidence, no free-text notes, PCA s.13 [4] false-case warning. Delete with confirm.
- `lib/validate.ts`: `validateEntry` (exported as `registry.api.validateEntry`).
- Hub tile "Accounts involved".

## Tests
T-SIGNALS (fixtures `stripped-q60.jpg`, `exif-q92.jpg` < 20 KB, plus PNG, garbage, C2PA marker), T-REG1 (validateEntry), T-NOXCASE (entries of one case never visible in another); Playwright `p2-taeen.spec.ts`: S1 item → signals headline `no_indicators`, toggle off; add a registry entry with exactly one label; both viewports.

## Cut line (13:00)
Expert-review sheet beyond one paragraph; registry grouping (flat list).
