// Law-Mate's passages and offline search (moved unchanged from the original LawMate tab, Guided Clarity spec 13):
// the card for every passage id the server can return, and the word search used when the server cannot be reached.
import type { TFunction } from 'i18next';
import { ACTS, actOf, CHECKLIST, FAQ, fold, SITUATIONS, SUPPORT, WHO } from './law';

export const MAX = 500;
export const SHOW = 4;

/** The server's own card, used for passages this page has no text for (the app's help steps, kb-*). */
export interface Card { id: string; title: string; body?: string; steps?: string[]; source?: string; tel?: string | null }
export interface LawResult { available: boolean; mode: 'search' | 'llm' | 'none'; ids: string[]; answer: string | null; answerable: boolean | null; cards?: Card[] }
/** One reply. `local` is the word search on the phone; `why` says if that was because of being offline or a server error. */
export type Reply =
  | { kind: 'answer'; ids: string[]; ai: string | null; local: boolean; why?: 'offline' | 'error'; cards?: Card[] }
  | { kind: 'none'; why?: 'offline' | 'error' };
export interface Turn { id: number; q: string; reply: Reply | null }

/** One passage as a card: title, body, sources, and where it leads (a law section or a phone number). */
export interface View { title: string; body: string; refs: number[]; section?: string; tel?: string }

/** The card for any passage id the server can return (the same ids as apps/api/app/modules/assist/lawmate.py). */
export function view(id: string, t: TFunction<'home'>, lng?: string): View | null {
  const tx = (k: string) => (lng ? t(k, { lng }) : t(k));
  if (id.startsWith('faq-')) {
    const f = FAQ.find((x) => `faq-${x.id}` === id);
    return f ? { title: tx(`law.faq.${f.id}.q`), body: tx(`law.faq.${f.id}.a`), refs: f.refs, section: f.section } : null;
  }
  if (id.startsWith('support-')) {
    const w = SUPPORT.find((x) => `support-${x.id}` === id);
    return w ? { title: tx(`law.support.${w.id}.name`), body: tx(`law.support.${w.id}.role`), refs: [w.ref] } : null;
  }
  if (id.startsWith('who-')) {
    const w = WHO.find((x) => `who-${x.id}` === id);
    return w ? { title: tx(`law.who.${w.id}.name`), body: tx(`law.who.${w.id}.role`), refs: [w.ref], tel: w.tel } : null;
  }
  if (id.startsWith('sit-')) {
    const s = SITUATIONS.find((x) => `sit-${x.id}` === id);
    return s ? { title: tx(`law.sit.${s.id}.label`), body: `${tx(`law.sit.${s.id}.lead`)} ${tx(`law.sit.${s.id}.first`)}`, refs: [...new Set(s.sections.map((x) => actOf(x)?.ref ?? 3))], section: s.sections[0] } : null;
  }
  if (id === 'court-evidence') return { title: tx('law.court.evTitle'), body: ['e1', 'e2', 'e3'].map((e) => tx(`law.court.${e}`)).join(' '), refs: [5] };
  if (id === 'court-limits') return { title: tx('law.court.limitsTitle'), body: ['takedown', 'blocking'].map((e) => tx(`law.court.${e}`)).join(' '), refs: [3, 7] };
  if (id === 'court-tribunals') return { title: tx('law.court.title'), body: tx('law.court.tribunals'), refs: [14] };
  if (id === 'court-pca') return { title: tx('law.court.title'), body: tx('law.court.pca'), refs: [4] };
  if (id.startsWith('court-')) {
    const s = id.slice(6);
    return { title: tx(`law.court.${s}.t`), body: tx(`law.court.${s}.b`), refs: [3] };
  }
  if (id === 'ready') return { title: tx('law.ready.title'), body: tx('law.ready.intro'), refs: [...new Set(CHECKLIST.map((c) => c.ref))] };
  if (id === 'law-updated') return { title: tx('law.title'), body: tx('law.updated'), refs: [3] };
  const act = actOf(id);
  return act ? { title: `${tx(`law.acts.${act.id}.name`)}, ${tx(`law.sec.${id}.name`)}`, body: tx(`law.sec.${id}.means`), refs: [act.ref], section: id } : null;
}

/** Every passage id, for the offline word search. */
const ALL_IDS = [
  ...ACTS.flatMap((a) => a.sections), ...SITUATIONS.map((s) => `sit-${s.id}`), ...WHO.map((w) => `who-${w.id}`),
  ...SUPPORT.map((w) => `support-${w.id}`), ...FAQ.map((f) => `faq-${f.id}`), 'court-evidence', 'court-limits', 'ready',
];

/** Offline fallback: passages ranked by how many of the question's words (3+ letters) they contain, in either language. */
export function localSearch(t: TFunction<'home'>, question: string): string[] {
  const words = [...new Set(fold(question).split(/[\s,.?!।]+/).filter((w) => w.length >= 3))];
  return ALL_IDS
    .map((id) => {
      const hay = fold(['en', 'bn'].map((l) => { const v = view(id, t, l); return v ? `${v.title} ${v.body}` : ''; }).join(' '));
      return { id, n: words.filter((w) => hay.includes(w)).length };
    })
    .filter((x) => x.n >= Math.min(2, words.length))
    .sort((a, b) => b.n - a.n)
    .slice(0, SHOW)
    .map((x) => x.id);
}
