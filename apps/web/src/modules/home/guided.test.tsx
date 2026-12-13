// Guided Clarity regression tests (spec 21): the six kinds keep every original situation and its routing; the views
// keep deep links and Back; the floating Law-Mate keeps consent off, never sends a suggestion by itself, keeps its chat
// when minimised, sends once on rapid clicks, says so honestly on errors and retries, and QuickExit closes it at once
// and drops an answer still on its way.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { bus } from '@/core/events';
import { i18n, setLang } from '@/core/i18n';
import { LawHub } from './components/LawHub';
import { LawMateDock } from './components/LawMateDock';
import { LawMateProvider } from './components/LawMateContext';
import bn from './i18n/bn.json';
import en from './i18n/en.json';
import { CATEGORIES, categoryOf, DESTINATIONS, sectionsFor, SITUATIONS, VIEWS } from './law';

beforeAll(async () => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollIntoView ??= () => {};
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
  i18n.addResourceBundle('en', 'home', en);
  i18n.addResourceBundle('bn', 'home', bn);
  await setLang('en');
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/'); });

type Tree = { [k: string]: string | Tree };
const get = (tree: Tree, path: string) => path.split('.').reduce<string | Tree | undefined>((n, k) => (typeof n === 'object' ? n[k] : undefined), tree);
const json = (data: unknown) => Promise.resolve(new Response(JSON.stringify(data), { status: 200 }));
const page = () => render(<MemoryRouter><LawMateProvider><LawHub /><LawMateDock /></LawMateProvider></MemoryRouter>);
const openMate = () => act(async () => { fireEvent.click(screen.getByTestId('law-ask-mate')); });

describe('guided clarity: original mappings', () => {
  it('every one of the 13 situations is in exactly one kind, and routes to exactly its original sections', () => {
    const grouped = CATEGORIES.flatMap((c) => [...c.situations]);
    expect([...grouped].sort()).toEqual(SITUATIONS.map((s) => s.id).sort());
    expect(new Set(grouped).size).toBe(grouped.length);
    for (const s of SITUATIONS) {
      expect(categoryOf(s.id), s.id).toBeDefined();
      expect(sectionsFor(s.id, false)).toEqual(s.sections); // unchanged routing
      expect(sectionsFor(s.id, true)).toEqual([...new Set([...s.sections, 'pca-8-6', 'child-privacy'])]); // unchanged under-18 rule
    }
  });

  it('the four destinations hold the six original views, and every new label exists in both languages', () => {
    expect(DESTINATIONS.flatMap((d) => [...d.views]).sort()).toEqual(VIEWS.filter((v) => v !== 'mate').sort());
    const keys = [
      ...CATEGORIES.flatMap((c) => [`gc.cat.${c.id}.t`, `gc.cat.${c.id}.b`]),
      ...DESTINATIONS.flatMap((d) => [`gc.dest.${d.id}.t`, `gc.dest.${d.id}.b`]),
      'gc.eyebrow', 'gc.title', 'gc.mate.tag', 'gc.mate.sent', 'gc.mate.offline', 'gc.mate.retry',
    ];
    for (const lang of [en, bn]) for (const k of keys) expect(typeof get(lang.law as Tree, k), k).toBe('string');
  });

  it('a situation reached through its kind shows the same sections as before, and the under-18 switch stays visible first', async () => {
    render(<MemoryRouter><LawHub /></MemoryRouter>);
    expect(screen.getByRole('switch', { name: en.law.sit.minor.label })).toBeTruthy(); // before any choice
    for (const c of CATEGORIES) {
      if (c.situations.length === 1) continue;
      fireEvent.click(await screen.findByRole('button', { name: new RegExp(en.law.gc.cat[c.id].t) }));
      fireEvent.click(await screen.findByRole('button', { name: en.law.sit[c.situations[1] as 'ai'].label }));
      await waitFor(() => {
        const shown = [...document.querySelectorAll('[data-sit-law]')].map((e) => (e as HTMLElement).dataset.sitLaw);
        expect(shown, c.situations[1]).toEqual(sectionsFor(c.situations[1] as string, false));
      });
      fireEvent.click(screen.getByRole('button', { name: en.law.gc.sit.back }));
    }
  }, 20_000);

  it('"Not sure" lists every situation', () => {
    render(<MemoryRouter><LawHub /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: en.law.gc.sit.notSure }));
    for (const s of SITUATIONS) expect(screen.getByRole('button', { name: en.law.sit[s.id as 'ai'].label })).toBeTruthy();
  });
});

describe('guided clarity: navigation', () => {
  it('a deep link opens its view, switching adds a history entry, and Back returns to the previous view', async () => {
    history.replaceState(null, '', '/#law-court');
    render(<MemoryRouter><LawHub /></MemoryRouter>);
    expect(screen.getByTestId('law-timeline')).toBeTruthy();
    await act(async () => {
      fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(en.law.gc.dest.support.t) }));
      fireEvent.click(screen.getByRole('tab', { name: new RegExp(en.law.gc.dest.support.t) }));
    });
    expect(location.hash).toBe('#law-who');
    expect(document.querySelector('[data-who="pcsw"] a[href="tel:01320000888"]')).not.toBeNull();
    await act(async () => { history.replaceState(null, '', '/#law-court'); window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(screen.getByTestId('law-timeline')).toBeTruthy();
  });

  it('#law-mate opens the companion (the original Law-Mate route still works)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => json({ llm: false }));
    history.replaceState(null, '', '/#law-mate');
    page();
    expect(await screen.findByTestId('mate-input')).toBeTruthy();
  });
});

describe('guided clarity: Law-Mate companion', () => {
  it('a suggestion only fills the box: nothing is sent until Ask', async () => {
    const posts: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      if (String(url).includes('/assist/info')) return json({ llm: true });
      posts.push(String(init?.body));
      return json({ available: true, mode: 'search', ids: ['csa-25'], answer: null, answerable: true });
    });
    page();
    await openMate();
    fireEvent.click(screen.getByRole('button', { name: en.law.faq.threat.q }));
    expect((screen.getByTestId('mate-input') as HTMLTextAreaElement).value).toBe(en.law.faq.threat.q);
    expect(posts).toHaveLength(0);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false'); // consent off by default
    fireEvent.click(screen.getByTestId('mate-ask'));
    expect(await screen.findByText(en.law.mate.found)).toBeTruthy();
    expect(posts).toHaveLength(1);
    expect(JSON.parse(posts[0]).llm).toBe(false);
  });

  it('rapid clicks send one request; minimising keeps the chat and reopening shows it again', async () => {
    let calls = 0;
    let release: () => void = () => {};
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/assist/info')) return json({ llm: false });
      calls++;
      return new Promise((ok) => { release = () => ok(new Response(JSON.stringify({ available: true, mode: 'search', ids: ['csa-25'], answer: null, answerable: true }), { status: 200 })); });
    });
    page();
    await openMate();
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'threat to share' } });
    const ask = screen.getByTestId('mate-ask');
    fireEvent.click(ask); fireEvent.click(ask); fireEvent.click(ask);
    await act(async () => { release(); });
    expect(await screen.findByText(en.law.mate.found)).toBeTruthy();
    expect(calls).toBe(1);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: en.law.gc.mate.minimise })); });
    expect(screen.queryByTestId('mate-input')).toBeNull();
    await openMate();
    expect(screen.getByText('threat to share')).toBeTruthy(); // the same chat, still in memory
  });

  it('a server error is said honestly, and Try again asks the server again', async () => {
    let fail = true;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/assist/info')) return json({ llm: false });
      if (fail) return Promise.resolve(new Response('{}', { status: 503 }));
      return json({ available: true, mode: 'search', ids: ['csa-40'], answer: null, answerable: true });
    });
    page();
    await openMate();
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'police refuse complaint' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    expect(await screen.findByText(en.law.mate.local)).toBeTruthy(); // word search on the phone, labelled as such
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: en.law.gc.mate.retry }));
    expect(await screen.findByText(en.law.mate.found)).toBeTruthy();
  });

  it('when the server says its search is not installed, the page searches by keyword (the contract), not "nothing found"', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => (String(url).includes('/assist/info') ? json({ llm: false }) : json({ available: false, mode: 'none', ids: [], answer: null, answerable: null })));
    page();
    await openMate();
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'threatening to share sexual picture' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    expect(await screen.findByText(en.law.mate.local)).toBeTruthy();
  });

  it('QuickExit closes the panel at once, wipes the chat, and a late answer never reopens or refills it', async () => {
    let release: () => void = () => {};
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/assist/info')) return json({ llm: true });
      return new Promise((ok) => { release = () => ok(new Response(JSON.stringify({ available: true, mode: 'search', ids: ['csa-25'], answer: null, answerable: true }), { status: 200 })); });
    });
    page();
    await openMate();
    fireEvent.click(await screen.findByRole('switch')); // consent given for this chat
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'pending question' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    await act(async () => { bus.emit('session:locked', {}); }); // what quickExit() emits first
    expect(screen.queryByTestId('mate-input')).toBeNull();
    await act(async () => { release(); });
    expect(screen.queryByTestId('mate-input')).toBeNull();
    await openMate();
    expect(screen.queryByText('pending question')).toBeNull();
    expect(screen.queryByText(en.law.mate.found)).toBeNull();
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false'); // consent forgotten too
  });

  it('stores nothing: no localStorage or sessionStorage writes while chatting', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem');
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => (String(url).includes('/assist/info') ? json({ llm: false }) : json({ available: true, mode: 'search', ids: ['csa-25'], answer: null, answerable: true })));
    page();
    await openMate();
    fireEvent.change(screen.getByTestId('mate-input'), { target: { value: 'threat' } });
    fireEvent.click(screen.getByTestId('mate-ask'));
    await screen.findByText(en.law.mate.found);
    expect(set).not.toHaveBeenCalled();
  });
});

describe('guided clarity: Law-Mate inside the app', () => {
  it('shows on app screens without the logo marks, speaks of the app, and stays off /app/assist', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => json({ llm: false }));
    const { default: AppCompanion } = await import('./components/AppCompanion');
    render(<MemoryRouter initialEntries={['/app/home']}><AppCompanion /></MemoryRouter>);
    const launcher = await screen.findByTestId('lawmate-launcher');
    // the logo's shield path never appears in the app (the brand stays off the disguised app)
    expect(launcher.querySelector('path[d^="M40 25.5"]')).toBeNull();
    fireEvent.click(launcher);
    expect(await screen.findByText(en.law.gc.app.welcome)).toBeTruthy();
    expect(screen.getByText(en.law.gc.app.sent, { exact: false })).toBeTruthy();
    cleanup();
    render(<MemoryRouter initialEntries={['/app/assist']}><AppCompanion /></MemoryRouter>);
    await act(async () => { await Promise.resolve(); });
    expect(screen.queryByTestId('lawmate-launcher')).toBeNull();
  });

  it('the in-app wording exists in both languages', () => {
    for (const lang of [en, bn]) for (const k of ['welcome', 'sent', 'offline', 'aiHint']) expect(typeof get(lang.law as Tree, `gc.app.${k}`), k).toBe('string');
  });
});
