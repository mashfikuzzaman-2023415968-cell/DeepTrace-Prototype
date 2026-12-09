# p2-taeen progress: Signals and account registry

## Built (nothing cut)
- `/app/signals/:id` S6: three states (`no_indicators` says "does not mean the picture is real"), band chip low or medium, never a number; reasons in plain words; "manifest not read" line; disclaimer and law link; "Include this in my pack" off by default; "Ask an expert to review" sheet with Simulated badge. Saves `SignalResult` and custody `signal_run`. Re-pick flow for pictures that are not kept.
- `lib/analyse.ts`: format by magic bytes; JPEG `exif_stripped` and `recompressed` (< 85) count; provenance reason shown, never counted. S1 seed screenshot (PNG) is `no_indicators`, so demo beat 4 is deterministic.
- `/app/registry`: grouped by platform, label chip, incident, seen date, evidence count, report status, PCSW and lawyer pack toggles, the permanent "Private to this case" note, empty state.
- `/app/registry/edit/:id?`: username, profile link, post link, platform, time, incident, label (radio, none preselected), authority reference for Officially verified, link sealed evidence, PCA s.13 warning, delete with confirmation. No free-text notes.
- `registry.api.validateEntry`; hub tile "Accounts involved".

## Tests
- T-SIGNALS (6), T-REG1 (4), T-NOXCASE (1) in Vitest.
- `e2e/p2-taeen.spec.ts` (3 tests x 2 viewports): S1 signals `no_indicators`, no "%", toggle off, law link; re-pick refuses a different file and analyses the same one (`indicators_found`, medium); registry entry with exactly one label, Officially verified without reference refused.

## Screenshots (`img/`, 390 and 1440 px, bn and en)
signals-none, signals-pick, signals-found, registry, registry-edit.

## Hand-off for Phase 3
- Pack (p3-taeen) reads `EvidenceItem.signals.includeInPack` and `RegistryEntry.includeIn` (`'pcsw' | 'lawyer'`).
- Other modules writing registry entries (p2-sara observed channels, p2-raisa survivor-reported, p2-salwa approved matches) can call `getModuleApi('registry')?.validateEntry(draft)` first; an empty list means valid.
