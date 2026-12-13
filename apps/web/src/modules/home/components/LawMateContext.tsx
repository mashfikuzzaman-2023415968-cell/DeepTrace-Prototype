// Law-Mate's one chat, shared by the floating Guardian Orb, its panel and Know the law (Guided Clarity spec 11 to 15).
// The request, the server contract (POST /assist/law, GET /assist/info) and the offline word search are unchanged
// from the original Law-Mate tab; only where the chat lives moved. Nothing is saved: the chat is React state in memory,
// gone when the page closes. QuickExit (bus `session:locked`) closes the panel, wipes the chat and drops any answer
// still on its way, so a late response can never reopen or refill it.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/core/api';
import { bus } from '@/core/events';
import { useUi } from '@/core/state/ui';
import { localSearch, MAX, type LawResult, type Reply, type Turn } from '../lawmate';

const KEEP = 4;

/** Everything the orb, the panel and Know the law share. */
export interface LawMateState {
  open: boolean;
  openPanel: () => void;
  closePanel: () => void;
  turns: Turn[];
  busy: boolean;
  text: string;
  setText: (s: string) => void;
  ai: boolean;
  setAi: (on: boolean) => void;
  offered: boolean;
  ask: (q: string) => Promise<void>;
  retry: (turnId: number) => void;
  clear: () => void;
  /** Bumps once per answer: the orb glows once. */
  glow: number;
  /** The person's choice to keep the orb still (memory only). */
  still: boolean;
  setStill: (on: boolean) => void;
  /** Know the law registers how to open a law section; the panel's "Read it in the laws" uses it. */
  registerReader: (f: ((section: string) => void) | null) => void;
  read: (section: string) => void;
  canRead: boolean;
  /** Mounted by the app shell (after the PIN): the wording speaks of the app, not of a page. */
  inApp: boolean;
}

const Ctx = createContext<LawMateState | null>(null);

/** The single Law-Mate chat for the page: once around a public page, or once in the app shell (`inApp`). */
export function LawMateProvider({ children, inApp = false }: { children: ReactNode; inApp?: boolean }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [ai, setAi] = useState(false); // never on by itself (no pre-ticked consent)
  const [offered, setOffered] = useState(false);
  const [glow, setGlow] = useState(0);
  const [still, setStill] = useState(false);
  const [canRead, setCanRead] = useState(false);
  const next = useRef(0);
  const gen = useRef(0); // bumped by Clear and QuickExit: answers from an older generation are dropped
  const inflight = useRef(false); // guards rapid double clicks before React re-renders `busy`
  const asked = useRef(false);
  const reader = useRef<((section: string) => void) | null>(null);
  const turnsRef = useRef(turns);
  useEffect(() => { turnsRef.current = turns; }, [turns]);

  // GET /assist/info once, when the panel first opens (not on page load): it decides whether the AI switch is offered.
  useEffect(() => {
    if (!open || asked.current) return;
    asked.current = true;
    let live = true;
    void api.get<{ llm: boolean }>('/assist/info').then((r) => { if (live) setOffered(r.ok && r.data.llm); });
    return () => { live = false; asked.current = false; };
  }, [open]);

  const clear = useCallback(() => {
    gen.current += 1;
    inflight.current = false;
    setTurns([]);
  }, []);

  // QuickExit: close at once, forget the chat and the consent, and drop anything still on its way.
  useEffect(() => bus.on('session:locked', () => {
    gen.current += 1;
    inflight.current = false;
    setOpen(false);
    setTurns([]);
    setText('');
    setAi(false);
  }), []);

  const run = useCallback(async (id: number, question: string, history: { q: string; a: string | null }[]) => {
    const mine = gen.current;
    inflight.current = true;
    const r = await api.post<LawResult>('/assist/law', { text: question, lang, llm: offered && ai, history });
    if (mine !== gen.current) return; // cleared or exited meanwhile: never show it
    inflight.current = false;
    let reply: Reply;
    if (r.ok && r.data.available && r.data.mode !== 'none') {
      const d = r.data;
      reply = d.mode === 'llm' && !d.answerable ? { kind: 'none' } : { kind: 'answer', ids: d.ids, ai: d.mode === 'llm' ? d.answer : null, local: false, cards: d.cards };
    } else {
      // `available: false` (the server's search is not installed) or no server at all: the page searches by keyword,
      // as the contract says. Offline and server errors are told apart so the screen can say which.
      const why = r.ok ? undefined : typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error';
      const ids = localSearch(t, question);
      reply = ids.length ? { kind: 'answer', ids, ai: null, local: true, why } : { kind: 'none', why };
    }
    if (reply.kind === 'answer' && reply.ids.length === 0 && !reply.ai) reply = { kind: 'none' };
    setTurns((th) => th.map((x) => (x.id === id ? { ...x, reply } : x)));
    setGlow((g) => g + 1);
  }, [ai, lang, offered, t]);

  const ask = useCallback(async (q: string) => {
    const question = q.trim().slice(0, MAX);
    if (!question || inflight.current) return;
    const history = turnsRef.current.filter((x) => x.reply).slice(-3)
      .map((x) => ({ q: x.q, a: x.reply?.kind === 'answer' ? x.reply.ai?.slice(0, 2000) ?? null : null }));
    const id = next.current++;
    inflight.current = true;
    setTurns((th) => [...th, { id, q: question, reply: null }].slice(-KEEP));
    setText('');
    await run(id, question, history);
  }, [run]);

  const retry = useCallback((turnId: number) => {
    if (inflight.current) return;
    const turn = turnsRef.current.find((x) => x.id === turnId);
    if (!turn) return;
    setTurns((th) => th.map((x) => (x.id === turnId ? { ...x, reply: null } : x)));
    void run(turnId, turn.q, []);
  }, [run]);

  const registerReader = useCallback((f: ((section: string) => void) | null) => { reader.current = f; setCanRead(!!f); }, []);
  const read = useCallback((section: string) => {
    reader.current?.(section);
    // On a phone the sheet covers the page: close it so the law opens in view. On a laptop the panel stays beside it.
    if (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches) setOpen(false);
  }, []);

  const value = useMemo<LawMateState>(() => ({
    open, openPanel: () => setOpen(true), closePanel: () => setOpen(false), turns, busy: turns.some((x) => x.reply === null),
    text, setText, ai, setAi, offered, ask, retry, clear, glow, still, setStill, registerReader, read, canRead, inApp,
  }), [open, turns, text, ai, offered, ask, retry, clear, glow, still, registerReader, read, canRead, inApp]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The page's Law-Mate. Throws outside LawMateProvider (a programming error). */
// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export function useLawMate(): LawMateState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLawMate needs LawMateProvider');
  return v;
}

/** Law-Mate if a provider is above, else null (Know the law also renders alone, e.g. in tests). */
// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export function useOptionalLawMate(): LawMateState | null {
  return useContext(Ctx);
}
