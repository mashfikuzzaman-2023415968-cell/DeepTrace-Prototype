// What the homepage shows, as i18n keys and proposal reference numbers ([n] of proposal section 26).
// No visible text lives here: the words are in i18n/en.json and bn.json. Every figure is from the proposal.

/** The anchor id of each section of spec 7 (plus the P6 six-step section), in page order. The e2e test checks every one. */
export const SECTION_IDS = [
  'nav', 'hero', 'belief', 'selected', 'highlights', 'numbers', 'abuse', 'how', 'spread', 'loop', 'law', 'promises', 'serves', 'institutions', 'faq', 'footer',
] as const;
/** One of the homepage sections. */
export type SectionId = (typeof SECTION_IDS)[number];

/** Sections linked from the nav, in the order of spec 7 row 1; each label is `nav.<id>`. */
export const NAV_IDS: SectionId[] = ['selected', 'highlights', 'how', 'law', 'serves', 'institutions', 'faq'];

/** The 7 highlight cards (spec 7 row 3); `to` is the on-page section that explains more; `ref` cites the proposal. */
export const HIGHLIGHTS: { id: string; to: SectionId; ref?: number }[] = [
  { id: 'seal', to: 'how' }, { id: 'signals', to: 'how', ref: 23 }, { id: 'spread', to: 'spread' },
  { id: 'route', to: 'law', ref: 7 }, { id: 'before', to: 'loop', ref: 3 }, { id: 'followup', to: 'loop' }, { id: 'control', to: 'promises' },
];

/** The numbers band (spec 7 row 4). Values are exactly the proposal's; `ref` is the source shown under each. */
export const FIGURES = {
  report: { value: 0.485, ref: 1 },          // 48.5% of women know where to report violence [1]
  helpline: { value: 0.12, ref: 1 },         // 12% know the 109 helpline [1]
  tribunal: { value: 213, total: 2141, ref: 14 }, // 213 verdicts in 2,141 cases, 2014-2022 [14]
  pcsw: { value: 60808, ref: 13 },           // 60,808 women approached PCSW [13]
  zero: { value: 0 },                        // our design rule (proposal 14.1), not a statistic
} as const;

/** How it works: the screen flow of proposal 6.2, as 7 steps. */
export const HOW_STEPS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'] as const;
/** The re-spread loop of spec 1.3, six stages. */
export const LOOP_STEPS = ['s1', 's2', 's3', 's4', 's5', 's6'] as const;

/** The seven promises of proposal 6.1. */
export const PROMISES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'] as const;

/** Who it serves (proposal 13.1 and 6.10): tab ids and the source of each "gain". */
export const AUDIENCES: { id: string; ref?: number }[] = [
  { id: 'survivors' }, { id: 'families' }, { id: 'police', ref: 13 }, { id: 'legalaid', ref: 7 },
  { id: 'universities', ref: 10 }, { id: 'factories', ref: 11 }, { id: 'ngos' },
];
/** Universities with complaint committees: 45 public + 97 private (proposal 9.1 and 13.1) [10]. */
export const UNIVERSITIES_WITH_COMMITTEES = 142;

/** Price hypotheses of proposal 13.1 and 17.1, in Tk lakh a year. Always shown with "Hypothesis". */
export const PRICES: { id: string; lakh: number }[] = [
  { id: 'university', lakh: 1.5 }, { id: 'ngo', lakh: 1.0 }, { id: 'rmg', lakh: 10 },
];
/** The break-even mix of proposal 18.7 (a target, not a forecast). */
export const BREAK_EVEN = { rmg: 2, uni: 6, ngo: 5, totalLakh: 34 } as const;
/** The free pilot for universities (proposal 13.1). */
export const PILOT_DAYS = 90;

/** FAQ items (spec 7 row 12): q1..q10 with answers a1..a10. */
export const FAQ = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] as const;

/** Helplines of the proposal [12], in the order of spec 7 row 13. `tel` stays ASCII digits. */
export const HELPLINES: { key: string; tel: string }[] = [
  { key: 'footer.h999', tel: '999' }, { key: 'footer.h109', tel: '109' }, { key: 'footer.h1098', tel: '1098' },
  { key: 'footer.pcsw', tel: '01320000888' }, { key: 'footer.nlaso', tel: '16699' },
];
/** Bangladesh Bank hotline for money moved through mobile banking (proposal 6.5 B6) [12]. */
export const BANGLADESH_BANK = '16236';

/** The A-F idea list behind the selected workflow (proposal 6.0, shortlisted [43]). */
export const IDEAS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
/** The six steps of the selected workflow: i18n key, place on the 1000x400 journey map, and the ideas each one uses. */
export const JOURNEY: { key: string; x: number; y: number; ideas: (typeof IDEAS)[number][] }[] = [
  { key: 's1', x: 90, y: 290, ideas: ['f'] },
  { key: 's2', x: 260, y: 110, ideas: ['a'] },
  { key: 's3', x: 430, y: 290, ideas: ['b'] },
  { key: 's4', x: 590, y: 110, ideas: ['b'] },
  { key: 's5', x: 760, y: 290, ideas: ['c', 'd', 'e'] },
  { key: 's6', x: 920, y: 110, ideas: ['c', 'f'] },
];
/** The winding trail between the stops on the desktop map: it loops out and back in to each stop. */
export const TRAIL: [number, number][] = [
  [90, 290], [60, 150], [130, 70], [200, 230], [260, 330], [260, 110], [340, 240], [400, 80], [470, 60],
  [520, 230], [590, 330], [590, 110], [670, 240], [730, 80], [800, 60], [850, 230], [920, 330], [920, 110],
];
/** A smooth SVG path through every point (Catmull-Rom turned into cubic Béziers). */
export function smoothPath(p: [number, number][]): string {
  const r = (n: number) => Math.round(n * 10) / 10;
  let d = p.length ? `M${p[0][0]} ${p[0][1]}` : '';
  for (let k = 0; k < p.length - 1; k++) {
    const [p0, p1, p2, p3] = [p[k - 1] ?? p[k], p[k], p[k + 1], p[k + 2] ?? p[k + 1]];
    d += ` C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
