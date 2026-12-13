// Know the law: every id has its words in both languages, every situation points at real sections, search works in
// either script, and "Read it in the laws" opens the right section.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { i18n, setLang } from '@/core/i18n';
import { FingerprintDemo } from './components/FingerprintDemo';
import { LawHub } from './components/LawHub';
import { LawMateDock } from './components/LawMateDock';
import { LawMateProvider } from './components/LawMateContext';
import bn from './i18n/bn.json';
import en from './i18n/en.json';
import { ACTS, actOf, CHECKLIST, FAQ, matches, SITUATIONS, STEPS, SUPPORT, WHO, WITH_PENALTY } from './law';

beforeAll(async () => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollIntoView ??= () => {};
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
  i18n.addResourceBundle('en', 'home', en);
  i18n.addResourceBundle('bn', 'home', bn);
  await setLang('en');
});
afterEach(() => { cleanup(); history.replaceState(null, '', '/'); });

type Tree = { [k: string]: string | Tree };
const get = (tree: Tree, path: string) => path.split('.').reduce<string | Tree | undefined>((n, k) => (typeof n === 'object' ? n[k] : undefined), tree);

describe('know the law: data', () => {
  it('every act, section, penalty, situation, step and office has text in en and bn', () => {
    const keys = [
      ...ACTS.flatMap((a) => [`acts.${a.id}.name`, `acts.${a.id}.meta`, ...a.sections.flatMap((s) => [`sec.${s}.name`, `sec.${s}.says`, `sec.${s}.means`])]),
      ...[...WITH_PENALTY].map((s) => `sec.${s}.pen`),
      ...SITUATIONS.flatMap((s) => ['label', 'lead', 'first', 'also', 'keep'].map((k) => `sit.${s.id}.${k}`)),
      ...STEPS.flatMap((s) => [`court.${s}.t`, `court.${s}.b`, `court.${s}.s`]),
      ...WHO.flatMap((w) => [`who.${w.id}.name`, `who.${w.id}.role`]),
      ...SUPPORT.flatMap((w) => [`support.${w.id}.name`, `support.${w.id}.role`]),
      ...CHECKLIST.map((c) => `ready.${c.id}`),
      ...FAQ.flatMap((f) => [`faq.${f.id}.q`, `faq.${f.id}.a`]),
    ];
    for (const lang of [en, bn]) for (const k of keys) expect(typeof get(lang.law as Tree, k), k).toBe('string');
    const refs = [...ACTS.map((a) => a.ref), ...SUPPORT.map((w) => w.ref), ...WHO.map((w) => w.ref), ...CHECKLIST.map((c) => c.ref), ...FAQ.flatMap((f) => f.refs)];
    for (const n of refs) for (const lang of [en, bn]) expect(get(lang.ref as Tree, String(n)), `ref ${n}`).toBeTypeOf('string');
  });

  it('every situation and penalty points at a section of a real act, and no section is listed twice', () => {
    for (const s of [...SITUATIONS.flatMap((x) => x.sections), ...WITH_PENALTY, ...FAQ.flatMap((f) => f.section ?? [])]) expect(actOf(s), s).toBeDefined();
    const all = ACTS.flatMap((a) => a.sections);
    expect(new Set(all).size).toBe(all.length);
  });

  it('search matches every word, ignores case, and treats Bangla and ASCII digits alike', () => {
    expect(matches('ধারা ২৫ ছড়ানো', '25')).toBe(true);
    expect(matches('s.25 Sharing', 'SHARING ২৫')).toBe(true);
    expect(matches('s.25 Sharing', 'sharing court')).toBe(false);
    expect(matches('anything', '  ')).toBe(true);
    expect(matches('Ordinance 2025', '25')).toBe(false);
  });
});

/** Opens a destination (and a view inside it) the way a person does: Radix tabs react to mousedown, then click. */
const go = async (dest: RegExp, sub?: string) => {
  await act(async () => {
    fireEvent.mouseDown(screen.getByRole('tab', { name: dest }));
    fireEvent.click(screen.getByRole('tab', { name: dest }));
  });
  if (sub) await act(async () => {
    fireEvent.mouseDown(screen.getByRole('tab', { name: sub }));
    fireEvent.click(screen.getByRole('tab', { name: sub }));
  });
};

describe('know the law: screen', () => {
  const view = () => render(<MemoryRouter><LawHub /></MemoryRouter>);

  it('a situation shows its own sections, and "Read it in the laws" opens that section in the laws tab', async () => {
    view();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.law.gc.cat.reporting.t) })); // one situation: shown at once
    const shown = await screen.findAllByText(en.law.sec['csa-40'].name);
    expect(shown.length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: en.law.gc.res.expandAll }));
    await act(async () => fireEvent.click(screen.getAllByRole('button', { name: en.law.sit.toLaw })[0]));
    expect(screen.getByRole('tab', { name: en.law.tabs.acts }).getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-law-section="csa-40"]')).not.toBeNull();
  });

  it('the under-18 switch adds the child sections and note, and stores nothing', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    view();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.law.gc.cat.harassment.t) }));
    fireEvent.click(await screen.findByRole('button', { name: en.law.sit.stalking.label }));
    expect(screen.queryByTestId('law-minor')).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole('switch', { name: en.law.sit.minor.label })));
    expect((await screen.findByTestId('law-minor')).textContent).toContain('1098');
    expect((await screen.findAllByText(en.law.sec['pca-8-6'].name)).length).toBeGreaterThan(0);
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });

  it('search narrows the laws to the matching sections, and says when nothing matches', async () => {
    view();
    await go(new RegExp(en.law.gc.dest.explore.t));
    fireEvent.change(await screen.findByTestId('law-search'), { target: { value: 'affidavit' } });
    const found = [...document.querySelectorAll('[data-law-section]')].map((e) => (e as HTMLElement).dataset.lawSection);
    expect(found).toEqual(['csa-40']);
    fireEvent.change(screen.getByTestId('law-search'), { target: { value: 'zzzz' } });
    expect(screen.getByTestId('law-count').textContent).toBe(en.law.acts.empty);
  });

  it('ticking the checklist fills the progress, and nothing is written to storage', async () => {
    view();
    await go(new RegExp(en.law.gc.dest.act.t));
    const before = localStorage.length;
    fireEvent.click(document.querySelector('[data-ready=seal]') as HTMLElement);
    fireEvent.click(document.querySelector('[data-ready=aid]') as HTMLElement);
    expect(screen.getByTestId('ready-progress').textContent).toBe(`2 of ${CHECKLIST.length} ready`);
    expect(localStorage.length).toBe(before);
  });

  it('a question gets its answer in the chat, with sources and a link to the law', async () => {
    view();
    await go(new RegExp(en.law.gc.dest.explore.t), en.law.tabs.faq);
    fireEvent.click(screen.getByRole('button', { name: en.law.faq.police.q }));
    const answer = await screen.findByText(en.law.faq.police.a, {}, { timeout: 2000 });
    expect(answer.closest('[data-faq-answer]')?.querySelector('[data-source="3"]')).not.toBeNull();
    await act(async () => fireEvent.click(screen.getAllByRole('button', { name: en.law.faq.toLaw }).at(-1) as HTMLElement));
    expect(document.querySelector('[data-law-section="csa-40"]')).not.toBeNull();
  });
});

describe('know the law: Law-Mate, complaint draft and fingerprint', () => {
  const view = () => render(<MemoryRouter><LawMateProvider><LawHub /><LawMateDock /></LawMateProvider></MemoryRouter>);
  /** Opens the floating Law-Mate from the hub's "Ask Law-Mate" button (the orb's launcher does the same). */
  const openMate = () => act(async () => { fireEvent.click(screen.getByTestId('law-ask-mate')); });
  const json = (data: unknown) => Promise.resolve(new Response(JSON.stringify(data), { status: 200 }));
  afterEach(() => vi.restoreAllMocks());

  it('Law-Mate sends no AI request until the person switches it on, then labels the AI answer and shows its sections', async () => {
    const bodies: { llm: boolean; history: { q: string; a: string | null }[] }[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      if (String(url).includes('/assist/info')) return json({ llm: true });
      bodies.push(JSON.parse(String(init?.body)));
      const llm = bodies[bodies.length - 1].llm;
      return json({ available: true, mode: llm ? 'llm' : 'search', ids: ['csa-25', 'faq-threat', 'who-pcsw', 'sit-hacked', 'court-limits'], answer: llm ? 'A short cited answer.' : null, answerable: true });
    });
    view();
    await openMate();
    const sw = await screen.findByRole('switch');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'someone threatens to share my picture' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    expect(await screen.findByText(en.law.mate.found)).toBeTruthy();
    expect(bodies[0].llm).toBe(false);
    expect(document.querySelector('[data-mate="ai"]')).toBeNull();
    expect(document.querySelector('[data-mate-passage="csa-25"]')).not.toBeNull();

    fireEvent.click(sw);
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'and the penalty?' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    expect(await screen.findByText('A short cited answer.')).toBeTruthy();
    expect(bodies[1].llm).toBe(true);
    expect(bodies[1].history).toEqual([{ q: 'someone threatens to share my picture', a: null }]); // the follow-up carries the earlier turn
    expect(screen.getByText(en.law.mate.aiLabel)).toBeTruthy();
    expect(document.querySelector('[data-mate-passage="faq-threat"]')).not.toBeNull();
    expect(document.querySelector('[data-mate-passage="who-pcsw"] a[href="tel:01320000888"]')).not.toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: /more sources/ }).at(-1) as HTMLElement);
    expect(document.querySelectorAll('[data-mate-passage="court-limits"]').length).toBeGreaterThan(0);
  });

  it('Law-Mate falls back to a word search on the phone when the server is unreachable, and says when nothing fits', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    view();
    await openMate();
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'threatening to share sexual picture' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    expect(await screen.findByText(en.law.mate.local)).toBeTruthy();
    expect(document.querySelectorAll('[data-mate-passage]').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'cricket score' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    expect(await screen.findByText(/could not find a section/)).toBeTruthy();
  });

  it('the complaint draft names the matching sections, offers 999 first in danger, and saves nothing', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem');
    view();
    await go(new RegExp(en.law.gc.dest.act.t));
    const draft = () => screen.getByTestId('draft-text').textContent ?? '';
    expect(draft()).toContain(en.law.draft.kindAny);
    fireEvent.click(screen.getByRole('button', { name: en.law.draft.kind.threat }));
    expect(draft()).toContain(en.law.sec['csa-25'].name);
    expect(draft()).toContain(en.law.sec['pca-8-2'].name);
    fireEvent.click(screen.getByRole('button', { name: en.law.draft.yes }));
    expect(screen.getByTestId('draft-danger').getAttribute('href')).toBe('tel:999');
    fireEvent.click(screen.getByRole('button', { name: en.law.draft.clear }));
    expect(draft()).not.toContain(en.law.sec['csa-25'].name);
    expect(set).not.toHaveBeenCalled();
  });
});

describe('how it works: fingerprint demo', () => {
  it('computes SHA-256 on the page, and one flipped bit changes most of it', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<FingerprintDemo />);
    fireEvent.change(screen.getByTestId('fp-text'), { target: { value: 'abc' } });
    const hash = await screen.findByTestId('fp-hash');
    expect(hash.textContent?.replace(/\s/g, '')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    fireEvent.click(screen.getByTestId('fp-nudge'));
    const other = await screen.findByTestId('fp-other');
    expect(other.textContent?.replace(/\s/g, '')).not.toBe(hash.textContent?.replace(/\s/g, ''));
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
