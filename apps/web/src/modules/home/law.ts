// "Know the law" (homepage #law): the structure of proposal section 9. Words live in i18n under `lawhub`; this file
// holds only ids, the proposal reference [n] of each, which instrument a section belongs to, and the official links.
// Nothing here is new law: every section and number is in proposal 9.1 to 9.5 and its references [3] to [14], [19].

/** Topic filters for the laws tab. */
export const TOPICS = ['cyber', 'image', 'evidence', 'women', 'data', 'work', 'aid'] as const;
export type Topic = (typeof TOPICS)[number];

/** How settled an instrument is: an Act in force, an ordinance, a court guideline, or status still being verified. */
export type ActStatus = 'act' | 'ordinance' | 'guideline' | 'verify';

/** One law or instrument: its reference [n], status, topics, its sections in reading order, and an official link. */
export interface Act { id: string; ref: number; status: ActStatus; topics: Topic[]; sections: string[]; url?: string }

const BDLAWS = 'http://bdlaws.minlaw.gov.bd/';

/** The ten instruments of proposal 9.1, most used first. Section ids are `lawhub.sec.<id>` in i18n. */
export const ACTS: Act[] = [
  {
    id: 'csa', ref: 3, status: 'act', topics: ['cyber', 'image', 'evidence'], url: `${BDLAWS}act-1710.html`,
    sections: ['csa-2', 'csa-25', 'csa-40', 'csa-46', 'csa-30', 'csa-32', 'csa-43', 'csa-8'],
  },
  {
    id: 'pca', ref: 4, status: 'act', topics: ['image', 'evidence'], url: `${BDLAWS}act-1091.html`,
    sections: ['pca-4', 'pca-8-1', 'pca-8-2', 'pca-8-3', 'pca-8-6', 'pca-10', 'pca-5'],
  },
  {
    id: 'ev', ref: 5, status: 'act', topics: ['evidence'], url: `${BDLAWS}act-details-1416.html`,
    sections: ['ev-65b', 'ev-65b4', 'ev-85b', 'ev-88a', 'ev-45a', 'ev-146'],
  },
  { id: 'aid', ref: 7, status: 'verify', topics: ['aid'], sections: ['aid-med'] },
  { id: 'pdpo', ref: 8, status: 'ordinance', topics: ['data'], sections: ['pdpo-consent', 'pdpo-sensitive', 'pdpo-pen'] },
  { id: 'child', ref: 9, status: 'act', topics: ['women'], sections: ['child-privacy'] },
  { id: 'wcrp', ref: 6, status: 'act', topics: ['women'], sections: ['wcrp-10', 'wcrp-9b'] },
  { id: 'penal', ref: 6, status: 'act', topics: ['women'], sections: ['penal-354', 'penal-509'] },
  { id: 'hc', ref: 10, status: 'guideline', topics: ['work'], sections: ['hc-committee'] },
  { id: 'labour', ref: 11, status: 'ordinance', topics: ['work'], sections: ['labour-c190', 'labour-committee'] },
];

/** Sections whose penalty the proposal states; they show `lawhub.sec.<id>.pen` as a pill. */
export const WITH_PENALTY = new Set([
  'csa-25', 'pca-8-1', 'pca-8-2', 'pca-8-3', 'pca-8-6', 'pca-5', 'wcrp-10', 'wcrp-9b', 'penal-354', 'penal-509', 'pdpo-pen', 'labour-committee',
]);

/** The act a section id belongs to. */
export function actOf(section: string): Act | undefined {
  return ACTS.find((a) => a.sections.includes(section));
}

/** Six situations (proposal 9.2 and 9.3), each with the sections that apply, most direct first. */
export const SITUATIONS: { id: string; sections: string[] }[] = [
  { id: 'threat', sections: ['csa-25', 'pca-8-2', 'csa-46', 'pca-10'] },
  { id: 'posted', sections: ['csa-25', 'pca-8-2', 'pca-8-3', 'aid-med'] },
  { id: 'ai', sections: ['csa-2', 'csa-25', 'ev-65b4'] },
  { id: 'police', sections: ['csa-40', 'csa-32', 'csa-30'] },
  { id: 'child', sections: ['pca-8-6', 'csa-25', 'child-privacy', 'pdpo-sensitive'] },
  { id: 'campus', sections: ['hc-committee', 'labour-committee', 'labour-c190'] },
  { id: 'harass', sections: ['csa-2', 'csa-25'] },
];

/** Complaint to verdict under the Cyber Suraksha Act (9.1: s.40, s.32, s.45, s.30), in order. */
export const STEPS = ['file', 'investigate', 'trial', 'compensation'] as const;

/** The honest evidence steps of proposal 9.5, and the limits under 9.1 "What the law does not do". */
export const EVIDENCE = ['e1', 'e2', 'e3', 'e4', 'e5'] as const;
export const LIMITS = ['takedown', 'blocking', 'interpretive', 'mediation'] as const;

/** Who does what (proposal 9.4). `tel` only for numbers in the verified service directory [12]; `url` only official pages. */
export const WHO: { id: string; ref: number; tel?: string; url?: string }[] = [
  { id: 'pcsw', ref: 12, tel: '01320000888' },
  { id: 'nlaso', ref: 12, tel: '16699' },
  { id: 'police', ref: 3 },
  { id: 'tribunal', ref: 14 },
  { id: 'ngo', ref: 12 },
  { id: 'platforms', ref: 19 },
  { id: 'stopncii', ref: 19 },
  { id: 'campus', ref: 10 },
  { id: 'ndga', ref: 8 },
  { id: 'btrc', ref: 3 },
];

/** Safe place, health and support (proposal 9.4, refs [49] to [51]). No phone number until the team has checked one. */
export const SUPPORT: { id: string; ref: number; url?: string }[] = [
  { id: 'occ', ref: 49 },
  { id: 'vsc', ref: 50, url: 'https://dmp.gov.bd/victim-support/' },
  { id: 'shelter', ref: 51 },
];

/** "Get ready" checklist before going to the police, PCSW or a lawyer; each item cites where it comes from. */
export const CHECKLIST: { id: string; ref: number }[] = [
  { id: 'seal', ref: 5 }, { id: 'dates', ref: 5 }, { id: 'accounts', ref: 5 }, { id: 'original', ref: 4 },
  { id: 'office', ref: 12 }, { id: 'helper', ref: 3 }, { id: 'refusal', ref: 3 }, { id: 'aid', ref: 12 }, { id: 'safety', ref: 12 },
];

/** Questions people ask, answered from proposal section 9; `section` links to the law, `tab` to another tab. */
export const FAQ: { id: string; refs: number[]; section?: string; tab?: 'who' }[] = [
  { id: 'ai', refs: [3], section: 'csa-2' },
  { id: 'threat', refs: [3], section: 'csa-25' },
  { id: 'police', refs: [3], section: 'csa-40' },
  { id: 'helper', refs: [3], section: 'csa-40' },
  { id: 'aid', refs: [12] },
  { id: 'mediation', refs: [7, 3], section: 'aid-med' },
  { id: 'time', refs: [3, 14], section: 'csa-32' },
  { id: 'compensation', refs: [3], section: 'csa-30' },
  { id: 'evidence', refs: [5], section: 'ev-65b4' },
  { id: 'picture', refs: [4], section: 'pca-4' },
  { id: 'child', refs: [4, 12], section: 'pca-8-6' },
  { id: 'apps', refs: [] },
  { id: 'safe', refs: [49, 50, 51], tab: 'who' },
];

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
/** Lower case with Bangla digits as ASCII, so "২৫" and "25" find the same section in either language. */
export function fold(s: string): string {
  return s.toLowerCase().replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

/** True when every word of the query appears in the text (an empty query matches everything). A number matches only
 *  as a whole number, so "25" finds s.25 but not 2025. */
export function matches(text: string, query: string): boolean {
  const hay = fold(text);
  return fold(query).split(/\s+/).filter(Boolean)
    .every((w) => (/^\d+$/.test(w) ? new RegExp(`(^|\\D)${w}(\\D|$)`).test(hay) : hay.includes(w)));
}
