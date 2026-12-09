# p3-salwa decisions

- **Pilot email:** Salwa chose to keep the placeholder on 10 Dec, so there is no commit for it.
- **Beats reload their scenario.** Each beat step loads its scenario fresh (wipe, seed, unlock), so the beats can run in any order. Only the "then" half of beat 7 (`/app/monitor`) keeps the S1 case from 7a. After a full page reload, that step meets the PIN screen; the presenter types 2468.
- **Beat 4 `:id`:** resolved to the S1 evidence item that has a picture (`sha256`), the sealed screenshot. The p2-taeen hand-off says it is deterministically `no_indicators`.
- **Beat 5:** two buttons, S1 `/app/plan` then S5 `/app/plan`, because spec 10.3 says "S1 then S5".
- **Persona names stay in Latin script in Bangla mode.** They come from `core/demo/scenarios.ts` (frozen) and are never re-typed in my strings.
- **The dashboard table lists visible groups only**, with no full type × outcome grid. A grid would need an empty cell for every absent pair, and a reader could take an empty cell as "hidden, under 10".
- **The dashboard header is my own dark variant, not `PageHeader`.** `PageHeader` is fixed `text-ink`, which cannot be read on the partner shell's night background.
- **Bar chart colour:** `bg-primary` on `bg-primary-soft` inside surface cards, with the label and count as text on every bar. The accent colour is only for the giant numbers on night (spec 6.1).
- **monitor `approve` validates with `evidenceIds: []`.** `validateEntry` does not check `evidenceIds`, so a placeholder id is not needed. The entry is written with `[ev.id]`.
- **monitor review errors:** a `RegistryRejected` shows "Nothing was saved". Any other failure shows a neutral line telling the survivor to check the case, because the store may already have written part of it.
- **No hub tiles:** neither `/demo` nor `/dashboard` is a survivor screen.
