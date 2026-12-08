# p2-taeen decisions

- **Re-pick when the picture is not kept.** The seal module stores the picture only for `safe` items (p1-sara). For any other sealed picture, signals asks for the same file again, checks its SHA-256 against the sealed fingerprint, analyses it in memory and stores nothing of it. A different file is refused.
- **Quality estimate** from the luminance DQT against libjpeg's Annex K table (sum ratio, libjpeg scaling); exact on the fixtures (60 and 92). Threshold 85 (spec 8.2).
- **Provenance marker** needs both ASCII labels `jumb` and `c2pa` (a real C2PA JUMBF box carries both), so a chance 4-byte match in compressed data does not count. Never counted toward the band; the manifest is not read (FR-4.5 is R).
- **Disclaimer link** goes to law card `csa-25` ("Sharing, or threatening to share, is an offence"), matching the proposal 15.3 line.
- **Expert review** sheet: one paragraph plus the Simulated badge (the cut line's form). Cites no section number; the proposal names the expert route in 15.5.
- **False-case warning**: "PCA s.13, up to 2 years [4]" from proposal section 534 row and risks table.
- **Registry labels** reuse core `EvidenceLabel` and `core:label.*`; platform, incident and report-state names are in the module's own strings.
- **Pack toggles** save one entry at a time (toggles of that entry are disabled while saving).
- Simplify pass: a saved signal result is shown as saved (no decrypt, no new custody entry per visit); "Check again" re-runs it.
- Not done (needs core, so a contract patch in a later phase): export `LABELS`/`PLATFORMS` from `core/contracts.ts` (now 3 copies); run `validateEntry` inside `caseStore.upsertRegistry`; a `getEvidence(id)` lookup.
