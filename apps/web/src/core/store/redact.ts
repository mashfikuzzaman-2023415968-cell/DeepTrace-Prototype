/**
 * The redaction review (CP-14 step 7, proposal 9.5): suggestions from plain-text patterns, and the one function that
 * hides chosen values everywhere a pack or a hand-over carries text. Suggestions only: nothing is hidden until the
 * person ticks it, and nothing is ever hidden silently.
 */
import type { PackSummary, RedactionKind } from '../contracts';

/** One value the person chose to hide, with what kind of detail it is. */
export interface Redaction { kind: RedactionKind; value: string }

/** What replaces a hidden value. A glyph, not a word, so the pack reads the same in both languages. */
export const HIDDEN = '▇▇▇';

const D = '[0-9০-৯]';
// Bangladeshi mobile numbers, ASCII or Bangla digits, with or without +88, spaces or dashes; never inside a longer number.
const PHONE = new RegExp(`(?<!${D})(?:\\+?(?:88|৮৮)[-\\s]?)?[0০][-\\s]?[1১][3-9৩-৯](?:[-\\s]?${D}){8}(?!${D})`, 'gu');
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu;
// Street-address cues: a cue word and the number after it ("House 12", "Road 5/A", "বাসা নং ১২", "রোড ৫").
const ADDRESS = /(?:\b(?:house|road|flat|sector|block|lane|holding)\s*(?:no\.?|#)?\s*[0-9][0-9A-Za-z/-]*)|(?:(?:বাসা|বাড়ি|রোড|সড়ক|ফ্ল্যাট|সেক্টর|ব্লক|লেন)\s*(?:নং|নম্বর)?\s*[0-9০-৯][0-9০-৯/-]*)/giu;
// A profile address (one path part, not a post) written in the person's own words is most likely their own profile.
const PROFILE = /https?:\/\/(?:www\.|m\.)?(?:facebook|fb|instagram|tiktok|x|twitter)\.com\/[A-Za-z0-9_.]+\/?(?=[\s,;)]|$)/giu;

/**
 * Suggests what to hide. `free` is text the person wrote (the story, captions, notes): every pattern runs on it.
 * `links` are the evidence links and account names themselves: only phones and emails run there, because the
 * abusive post or account is the evidence. Each value is suggested once.
 */
export function suggestRedactions(free: string[], links: string[] = []): Redaction[] {
  const out = new Map<string, RedactionKind>();
  const scan = (texts: string[], rules: [RedactionKind, RegExp][]) => {
    for (const s of texts) for (const [kind, re] of rules) for (const m of s.matchAll(re)) if (!out.has(m[0].trim())) out.set(m[0].trim(), kind);
  };
  scan(free, [['own_profile', PROFILE], ['email', EMAIL], ['phone', PHONE], ['address', ADDRESS]]);
  scan(links, [['email', EMAIL], ['phone', PHONE]]);
  return [...out].map(([value, kind]) => ({ kind, value }));
}

/** The text with every hidden value replaced by HIDDEN. Undefined stays undefined. */
export function redactText<T extends string | undefined>(s: T, hide: Redaction[]): T {
  if (!s) return s;
  return hide.reduce((acc, r) => (r.value ? acc.split(r.value).join(HIDDEN) : acc), s as string) as T;
}

/** How many values of each kind were hidden: all a pack or a hand-over ever says about them. */
export function redactionCounts(hide: Redaction[]): NonNullable<PackSummary['redactions']> {
  const n = new Map<RedactionKind, number>();
  for (const r of hide) n.set(r.kind, (n.get(r.kind) ?? 0) + 1);
  return [...n].map(([kind, count]) => ({ kind, count }));
}
