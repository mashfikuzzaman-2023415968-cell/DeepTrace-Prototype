// "Know the law" (homepage #law): the structure of proposal section 9. Words live in i18n under `lawhub`; this file
// holds only ids, the proposal reference [n] of each, which instrument a section belongs to, and the official links.
// Nothing here is new law: every section and number is in proposal 9.1 to 9.5 and its references [3] to [14], [19].
// The acts, support places and questions are in data/law.json, which Law-Mate on the API reads too.
import data from './data/law.json';

/** Topic filters for the laws tab. */
export const TOPICS = ['cyber', 'image', 'evidence', 'women', 'data', 'work', 'aid'] as const;
export type Topic = (typeof TOPICS)[number];

/** How settled an instrument is: an Act in force, an ordinance, a court guideline, or status still being verified. */
export type ActStatus = 'act' | 'ordinance' | 'guideline' | 'verify';

/** One law or instrument: its reference [n], status, topics, its sections in reading order, and an official link. */
export interface Act { id: string; ref: number; status: ActStatus; topics: Topic[]; sections: string[]; url?: string }

/** The ten instruments of proposal 9.1, most used first. Section ids are `law.sec.<id>` in i18n. */
export const ACTS = data.acts as Act[];

/** Sections whose penalty the proposal states; they show `lawhub.sec.<id>.pen` as a pill. */
export const WITH_PENALTY = new Set([
  'csa-25', 'pca-8-1', 'pca-8-2', 'pca-8-3', 'pca-8-6', 'pca-5', 'wcrp-10', 'wcrp-9b', 'penal-354', 'penal-509', 'pdpo-pen', 'labour-committee',
  'csa-18', 'csa-19', 'csa-21', 'csa-22', 'penal-506', 'penal-507', 'penal-384', 'penal-500',
]);

/** The act a section id belongs to. */
export function actOf(section: string): Act | undefined {
  return ACTS.find((a) => a.sections.includes(section));
}

/** Situations (proposal 9.2 and 9.3), each with the sections that apply, most direct first. */
export const SITUATIONS = data.situations as { id: string; sections: string[] }[];

/** Complaint draft: the offence sections a draft names for each kind of harm (a subset of SITUATIONS, offences only). */
export const DRAFT_KINDS: { id: string; sections: string[] }[] = [
  { id: 'threat', sections: ['csa-25', 'pca-8-2'] },
  { id: 'posted', sections: ['csa-25', 'pca-8-2', 'pca-8-3'] },
  { id: 'ai', sections: ['csa-2', 'csa-25'] },
  { id: 'harass', sections: ['csa-2'] },
];
/** Where a draft can be addressed (proposal 9.4) and what can be listed as kept. */
export const DRAFT_OFFICES = ['pcsw', 'thana', 'tribunal', 'committee'] as const;
export const DRAFT_PLATFORMS = ['facebook', 'messenger', 'whatsapp', 'imo', 'tiktok', 'telegram', 'other'] as const;
export const DRAFT_KEPT = ['screens', 'links', 'dates', 'pack'] as const;

/** Complaint to verdict under the Cyber Suraksha Act (9.1: s.40, s.32, s.45, s.30), in order. */
export const STEPS = data.steps as string[];

/** The honest evidence steps of proposal 9.5, and the limits under 9.1 "What the law does not do". */
export const EVIDENCE = data.evidence as string[];
export const LIMITS = data.limits as string[];

/** Who does what (proposal 9.4). `tel` only for numbers in the verified service directory [12]; `url` only official pages. */
export const WHO = data.who as { id: string; ref: number; tel?: string; url?: string }[];

/** Safe place, health and support (proposal 9.4, refs [49] to [51]). No phone number until the team has checked one. */
export const SUPPORT = data.support as { id: string; ref: number; url?: string }[];

/** "Get ready" checklist before going to the police, PCSW or a lawyer; each item cites where it comes from. */
export const CHECKLIST = data.checklist as { id: string; ref: number }[];

/** Questions people ask, answered from proposal section 9; `section` links to the law, `tab` to another tab. */
export const FAQ = data.faq as { id: string; refs: number[]; section?: string; tab?: 'who' }[];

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

/** Guided Clarity: the 13 situations grouped into six categories for the selector. Grouping only: every situation keeps
 *  its id and its sections (SITUATIONS above), so the routing result is the same whichever way it is reached. */
export const CATEGORIES = [
  { id: 'threats', situations: ['threat', 'coercion'] },
  { id: 'images', situations: ['posted', 'ai', 'private'] },
  { id: 'harassment', situations: ['harass', 'stalking', 'unwanted'] },
  { id: 'identity', situations: ['hacked', 'impersonation'] },
  { id: 'reporting', situations: ['police'] },
  { id: 'special', situations: ['child', 'campus'] },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]['id'];

/** The category a situation belongs to. */
export function categoryOf(situation: string): CategoryId | undefined {
  return CATEGORIES.find((c) => (c.situations as readonly string[]).includes(situation))?.id;
}

/** The sections a situation shows: its own, plus the child sections when the under-18 switch is on (unchanged rule). */
export function sectionsFor(situation: string, minor: boolean): string[] {
  const own = SITUATIONS.find((s) => s.id === situation)?.sections ?? [];
  return minor ? [...new Set([...own, 'pca-8-6', 'child-privacy'])] : own;
}

/** Support directory groups (proposal 9.4). Every WHO and SUPPORT entry appears in exactly one group. */
export const DIRECTORY = [
  { id: 'call', who: ['pcsw', 'nlaso', 'blast'], support: [] },
  { id: 'care', who: [], support: ['occ', 'vsc', 'shelter'] },
  { id: 'justice', who: ['police', 'tribunal'], support: [] },
  { id: 'online', who: ['platforms', 'stopncii'], support: [] },
  { id: 'orgs', who: ['ngo', 'campus'], support: [] },
  { id: 'info', who: ['ndga', 'btrc'], support: [] },
] as const;

/** Section ids for the destinations of Know the law. The seven original views keep their ids (and deep links). */
export const VIEWS = ['situation', 'acts', 'faq', 'ready', 'court', 'who', 'mate'] as const;
export type View = (typeof VIEWS)[number];
export const DESTINATIONS = [
  { id: 'guide', views: ['situation'] },
  { id: 'explore', views: ['acts', 'faq'] },
  { id: 'act', views: ['ready', 'court'] },
  { id: 'support', views: ['who'] },
] as const;
export type DestinationId = (typeof DESTINATIONS)[number]['id'];
export function destinationOf(view: View): DestinationId {
  return DESTINATIONS.find((d) => (d.views as readonly string[]).includes(view))?.id ?? 'guide';
}
