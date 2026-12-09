# p3-taeen decisions
- Lawyer section citations cut (spec cut line): the legal api gives card titles, not citations, and the legal module is Raisa's. Both variants share one layout; the lawyer variant adds the law card titles (`legal.api.legalCardTitle`) and the R13 lower-tier line ([3][4]). Plan step titles come from the `legal` i18n namespace.
- Distribution is counts per edge label plus "earliest seen" (never "origin"); no table (spec cut line).
- The evidence context prints URL, account and caption (proposal 9.5); the survivor's private `note` never goes in.
- Items are numbered in seal order; the custody log refers to items by number, never by internal id.
- Preview writes custody `included_in_pack` per item; "Save as PDF" writes `exported` then calls `window.print()`.
- Bangla never uses ভুক্তভোগী ("victim"): the watermark says "the person whose case this is" (যাঁর কেস, তিনি নিজে ...).
- No recipient name: the watermark names the pack type ("For PCSW or police only"); the cover omits the "For" row.
- Demo: `demo.contribute` saves a fictional PCSW choice (all sealed items, accounts marked for PCSW; no signals, no note) so demo beat 6 opens `/app/pack/print` directly. A real case starts with nothing chosen.
