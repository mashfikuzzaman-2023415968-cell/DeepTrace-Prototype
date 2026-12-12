// The response assistant (CP-14, spec 8.6 step 6, proposal 6.0 step 5, M16). Retrieval only: every answer is an entry
// of the verified knowledge base (`data/kb.json`), with its source and the date it was checked. Nothing is generated
// and nothing typed is stored. The emergency list is checked first, on every message, before anything is sent.
// Ranking: keywords here, plus meaning-based search (multilingual-e5-small on this computer's API, p7) when installed,
// plus an LLM re-check only when the person ticks the consent for that question. Both return entry ids only.
import { api } from '@/core/api';
import type { Lang, Platform, Situation } from '@/core/contracts';
import emergency from '../data/emergency.json';
import kb from '../data/kb.json';

/** One verified answer. */
export interface KbEntry {
  id: string; topic: string; title: Record<Lang, string>; steps: Record<Lang, string[]>; source: string; lastVerified: string;
  tags: string[]; situations: Situation[]; platforms: Platform[]; route?: string; tel?: string; asks?: string[];
}
/** What the API's meaning-based search returned: entry ids with their lead over the average entry. */
export interface Semantic { llm: boolean; entries: { id: string; score: number }[] }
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
 * ranked by keyword relevance plus the meaning-based lead (when `sem` is given) and boosted by the case's situations
 * and platforms; else the fallback (helplines). When the LLM chose (`sem.llm`), its order stands.
 */
export function answer(text: string, lang: Lang, ctx: CaseContext = { situations: [], platforms: [] }, sem?: Semantic): Answer {
  if (isEmergency(text)) return { kind: 'emergency' };
  if (sem?.llm) {
    const chosen = sem.entries.map((x) => ENTRIES.find((e) => e.id === x.id)).filter((e): e is KbEntry => !!e);
    return chosen.length ? { kind: 'answers', entries: chosen } : { kind: 'fallback' };
  }
  const q = normalise(text);
  const qw = words(text);
  const lead = new Map(sem?.entries.map((x) => [x.id, x.score]));
  const ranked = ENTRIES
    .map((e) => ({ e, r: relevance(e, q, qw, lang) + 100 * (lead.get(e.id) ?? 0) })) // a 0.04 lead weighs as 4 keyword points
    .filter((x) => x.r >= MIN_RELEVANCE || lead.has(x.e.id))
    .map((x) => ({
      ...x,
      score: x.r + (x.e.situations.some((s) => ctx.situations.includes(s)) ? 2 : 0)
        + (x.e.platforms.some((p) => ctx.platforms.includes(p)) ? 2 : 0),
    }))
    .sort((a, b) => b.score - a.score || b.r - a.r);
  return ranked.length ? { kind: 'answers', entries: ranked.slice(0, MAX_ANSWERS).map((x) => x.e) } : { kind: 'fallback' };
}

/** Asks this computer's API for meaning-based ranking (and the LLM, only with `llm` consent); undefined when unavailable. */
export async function semantic(text: string, llm: boolean): Promise<Semantic | undefined> {
  const r = await api.post<{ available: boolean; llm: boolean; entries: Semantic['entries'] }>('/assist/rank', { text, llm });
  return r.ok && r.data.available ? { llm: r.data.llm, entries: r.data.entries } : undefined;
}

/** Whether the API offers the LLM step (the consent is shown only then). */
export async function llmOffered(): Promise<boolean> {
  const r = await api.get<{ llm: boolean }>('/assist/info');
  return r.ok && r.data.llm;
}

/** Starter questions: the entries most useful for this case first (or the general ones), never more than four. */
export function suggestions(ctx: CaseContext): KbEntry[] {
  const fit = ENTRIES.filter((e) => e.situations.some((s) => ctx.situations.includes(s)) || e.platforms.some((p) => ctx.platforms.includes(p)));
  const base = ['preserve-evidence', 'stopncii', 'pcsw', 'talk'].map((id) => ENTRIES.find((e) => e.id === id)!);
  return [...new Set([...fit, ...base])].slice(0, 4);
}

/** A phone number in the reader's digits (Bangla digits for bn); `tel:` links keep ASCII. */
export const digits = (s: string, lang: Lang) => (lang === 'bn' ? s.replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]) : s);

/** One passage as the server's Law-Mate shows it (law section, situation, office, or a verified entry above). */
export interface LawCard {
  id: string; title: string; body?: string | null; pen?: string | null; steps?: string[] | null;
  refs?: { n: number; label: string }[]; source?: string | null; checked?: string | null; route?: string | null; tel?: string | null;
}
/** Law-Mate's reply for the app: the AI's guarded answer (only with consent), the verified entries it used, the law. */
export interface LawReply { ai: string | null; notCovered: boolean; entries: KbEntry[]; law: LawCard[] }

/**
 * Asks Law-Mate (the shared brain of the homepage and this screen): passages by meaning, and, only with `llm` consent,
 * a short AI answer written from them and checked by the server. `history` carries earlier turns for follow-ups.
 * Undefined when the server is unreachable (the keyword answer still works).
 */
export async function lawMate(text: string, lang: Lang, llm: boolean, history: { q: string; a: string | null }[]): Promise<LawReply | undefined> {
  const r = await api.post<{ available: boolean; mode: string; answer: string | null; answerable: boolean | null; cards: LawCard[] }>(
    '/assist/law', { text, lang, llm, history });
  if (!r.ok || !r.data.available) return undefined;
  const cards = r.data.cards ?? [];
  const entries = cards.filter((c) => c.id.startsWith('kb-')).map((c) => ENTRIES.find((e) => `kb-${e.id}` === c.id)).filter((e): e is KbEntry => !!e);
  return {
    ai: r.data.mode === 'llm' ? r.data.answer : null,
    notCovered: r.data.mode === 'llm' && r.data.answerable === false,
    entries,
    law: cards.filter((c) => !c.id.startsWith('kb-')),
  };
}
