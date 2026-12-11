// What the homepage shows, as i18n keys and proposal reference numbers ([n] of proposal section 26).
// No visible text lives here: the words are in i18n/en.json and bn.json. Every figure is from the proposal.

/** The public pages in sidebar order; each label is `nav.<id>`. */
export const PAGES = [
  { id: 'overview', path: '/' }, { id: 'how', path: '/how-it-works' }, { id: 'law', path: '/law' },
  { id: 'serves', path: '/who-it-serves' }, { id: 'institutions', path: '/institutions' }, { id: 'faq', path: '/faq' },
] as const;

/** The fictional case on the Overview (scenario S1's shape). `demo` marks a simulated reply; `next` is still to come. */
export const TIMELINE: { id: string; stage: 'seal' | 'prove' | 'help'; demo?: boolean; next?: boolean }[] = [
  { id: 'e1', stage: 'seal' }, { id: 'e2', stage: 'seal' }, { id: 'e3', stage: 'help' }, { id: 'e4', stage: 'prove' },
  { id: 'e5', stage: 'help' }, { id: 'e6', stage: 'help', demo: true }, { id: 'e7', stage: 'help', next: true },
];

/** The numbers band (spec 7 row 4). Values are exactly the proposal's; `ref` is the source shown under each. */
export const FIGURES = {
  report: { value: 0.485, ref: 1 },          // 48.5% of women know where to report violence [1]
  helpline: { value: 0.12, ref: 1 },         // 12% know the 109 helpline [1]
  tribunal: { value: 213, total: 2141, ref: 14 }, // 213 verdicts in 2,141 cases, 2014-2022 [14]
  pcsw: { value: 60808, ref: 13 },           // 60,808 women approached PCSW [13]
  zero: { value: 0 },                        // our design rule (proposal 14.1), not a statistic
} as const;

/** How it works: the screen flow of proposal 6.2, as 7 steps. `live` steps open in the app with no case; the rest need
 * a sealed case, so they point at the presenter launcher, which loads a fictional one. */
export const HOW_STEPS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'] as const;
export const HOW_LIVE: Partial<Record<(typeof HOW_STEPS)[number], string>> = { s1: '/app', s2: '/app/start' };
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

/** FAQ items (spec 7 row 12) grouped by topic; `n` is the q<n>/a<n> pair. */
export const FAQ_GROUPS: { id: string; items: string[] }[] = [
  { id: 'privacy', items: ['2', '7', '1'] }, { id: 'evidence', items: ['3', '5'] }, { id: 'reporting', items: ['4', '6'] },
  { id: 'followup', items: ['9', '10'] }, { id: 'about', items: ['8'] },
];

/** Helplines of the proposal [12], in the order of spec 7 row 13. `tel` stays ASCII digits. */
export const HELPLINES: { key: string; tel: string }[] = [
  { key: 'footer.h999', tel: '999' }, { key: 'footer.h109', tel: '109' }, { key: 'footer.h1098', tel: '1098' },
  { key: 'footer.pcsw', tel: '01320000888' }, { key: 'footer.nlaso', tel: '16699' },
];
/** Bangladesh Bank hotline for money moved through mobile banking (proposal 6.5 B6) [12]. */
export const BANGLADESH_BANK = '16236';
