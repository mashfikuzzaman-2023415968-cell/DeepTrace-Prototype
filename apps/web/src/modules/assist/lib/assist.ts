// The response assistant (CP-14, spec 8.6 step 6, proposal 6.0 step 5, M16). Retrieval only: every answer is an entry
// of the verified knowledge base (`data/kb.json`), with its source and the date it was checked. Nothing is generated,
// nothing is sent and nothing typed is stored. The emergency list is checked first, on every message.
import type { Lang, Platform, Situation } from '@/core/contracts';
import emergency from '../data/emergency.json';
import kb from '../data/kb.json';

/** One verified answer. */
export interface KbEntry {
  id: string; topic: string; title: Record<Lang, string>; steps: Record<Lang, string[]>; source: string; lastVerified: string;
  tags: string[]; situations: Situation[]; platforms: Platform[]; route?: string; tel?: string;
}
/** What the person's case adds to the ranking (never sent anywhere). */
export interface CaseContext { situations: Situation[]; platforms: Platform[] }
/** The answer to one message. */
export type Answer = { kind: 'emergency' } | { kind: 'answers'; entries: KbEntry[] } | { kind: 'fallback' };

export const ENTRIES = kb.entries as KbEntry[];
export const EMERGENCY: Record<Lang, string[]> = { en: emergency.en, bn: emergency.bn };

/** Lower case, one space between words (Bangla has no case; this keeps both scripts comparable). */
export const normalise = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const words = (s: string) => normalise(s).split(/[^\p{L}\p{N}.]+/u).filter(Boolean);

/** True when the message contains any phrase of the emergency list, in either language. */
export function isEmergency(text: string): boolean {
  const q = normalise(text);
  return [...EMERGENCY.en, ...EMERGENCY.bn].some((k) => q.includes(normalise(k)));
}

/** How well an entry answers the message, before the case's boost. Short tags must be whole words. */
function relevance(e: KbEntry, q: string, qw: string[], lang: Lang): number {
  const tagScore = e.tags.reduce((n, tag) => {
    const t = normalise(tag);
    const hit = t.length <= 3 ? qw.includes(t) : q.includes(t);
    return n + (hit ? 3 : 0);
  }, 0);
  const text = normalise([e.title[lang], ...e.steps[lang]].join(' '));
  const textScore = Math.min(3, qw.filter((w) => w.length >= 4 && text.includes(w)).length);
  return tagScore + textScore;
}

const MIN_RELEVANCE = 3; // one tag, or three words of the answer itself; below this we say "no verified answer"
const MAX_ANSWERS = 3;

/**
 * Answers a message: the emergency window first if any emergency phrase is present; else up to three verified entries,
 * ranked by relevance and boosted by the case's situations and platforms; else the fallback (helplines).
 */
export function answer(text: string, lang: Lang, ctx: CaseContext = { situations: [], platforms: [] }): Answer {
  if (isEmergency(text)) return { kind: 'emergency' };
  const q = normalise(text);
  const qw = words(text);
  const ranked = ENTRIES
    .map((e) => ({ e, r: relevance(e, q, qw, lang) }))
    .filter((x) => x.r >= MIN_RELEVANCE)
    .map((x) => ({
      ...x,
      score: x.r + (x.e.situations.some((s) => ctx.situations.includes(s)) ? 2 : 0)
        + (x.e.platforms.some((p) => ctx.platforms.includes(p)) ? 2 : 0),
    }))
    .sort((a, b) => b.score - a.score || b.r - a.r);
  return ranked.length ? { kind: 'answers', entries: ranked.slice(0, MAX_ANSWERS).map((x) => x.e) } : { kind: 'fallback' };
}

/** Starter questions: the entries most useful for this case first (or the general ones), never more than four. */
export function suggestions(ctx: CaseContext): KbEntry[] {
  const fit = ENTRIES.filter((e) => e.situations.some((s) => ctx.situations.includes(s)) || e.platforms.some((p) => ctx.platforms.includes(p)));
  const base = ['preserve-evidence', 'stopncii', 'pcsw', 'talk'].map((id) => ENTRIES.find((e) => e.id === id)!);
  return [...new Set([...fit, ...base])].slice(0, 4);
}

/** A phone number in the reader's digits (Bangla digits for bn); `tel:` links keep ASCII. */
export const digits = (s: string, lang: Lang) => (lang === 'bn' ? s.replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]) : s);
