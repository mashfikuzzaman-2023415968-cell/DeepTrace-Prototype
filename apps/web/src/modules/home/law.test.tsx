// Know the law: every id has its words in both languages, every situation points at real sections, search works in
// either script, and "Read it in the laws" opens the right section.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { i18n, setLang } from '@/core/i18n';
import { LawHub } from './components/LawHub';
import bn from './i18n/bn.json';
import en from './i18n/en.json';
import { ACTS, actOf, CHECKLIST, FAQ, matches, SITUATIONS, STEPS, SUPPORT, WHO, WITH_PENALTY } from './law';

beforeAll(async () => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollIntoView ??= () => {};
  i18n.addResourceBundle('en', 'home', en);
  i18n.addResourceBundle('bn', 'home', bn);
  await setLang('en');
});
afterEach(cleanup);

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

describe('know the law: screen', () => {
  const view = () => render(<MemoryRouter><LawHub /></MemoryRouter>);

  it('a situation shows its own sections, and "Read it in the laws" opens that section in the laws tab', async () => {
    view();
    fireEvent.click(screen.getByRole('button', { name: en.law.sit.police.label }));
    const shown = await screen.findAllByText(en.law.sec['csa-40'].name);
    expect(shown.length).toBeGreaterThan(0);
    await act(async () => fireEvent.click(screen.getAllByRole('button', { name: en.law.sit.toLaw })[0]));
    expect(screen.getByRole('tab', { name: en.law.tabs.acts }).getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-law-section="csa-40"]')).not.toBeNull();
  });

  it('search narrows the laws to the matching sections, and says when nothing matches', async () => {
    view();
    await act(async () => {
      fireEvent.mouseDown(screen.getByRole('tab', { name: en.law.tabs.acts }));
      fireEvent.click(screen.getByRole('tab', { name: en.law.tabs.acts }));
    });
    fireEvent.change(await screen.findByTestId('law-search'), { target: { value: 'affidavit' } });
    const found = [...document.querySelectorAll('[data-law-section]')].map((e) => (e as HTMLElement).dataset.lawSection);
    expect(found).toEqual(['csa-40']);
    fireEvent.change(screen.getByTestId('law-search'), { target: { value: 'zzzz' } });
    expect(screen.getByTestId('law-count').textContent).toBe(en.law.acts.empty);
  });

  it('ticking the checklist fills the progress, and nothing is written to storage', async () => {
    view();
    await act(async () => {
      fireEvent.mouseDown(screen.getByRole('tab', { name: en.law.tabs.ready }));
      fireEvent.click(screen.getByRole('tab', { name: en.law.tabs.ready }));
    });
    const before = localStorage.length;
    fireEvent.click(document.querySelector('[data-ready=seal]') as HTMLElement);
    fireEvent.click(document.querySelector('[data-ready=aid]') as HTMLElement);
    expect(screen.getByTestId('ready-progress').textContent).toBe(`2 of ${CHECKLIST.length} ready`);
    expect(localStorage.length).toBe(before);
  });

  it('a question gets its answer in the chat, with sources and a link to the law', async () => {
    view();
    await act(async () => {
      fireEvent.mouseDown(screen.getByRole('tab', { name: en.law.tabs.faq }));
      fireEvent.click(screen.getByRole('tab', { name: en.law.tabs.faq }));
    });
    fireEvent.click(screen.getByRole('button', { name: en.law.faq.police.q }));
    const answer = await screen.findByText(en.law.faq.police.a, {}, { timeout: 2000 });
    expect(answer.closest('[data-faq-answer]')?.querySelector('[data-source="3"]')).not.toBeNull();
    await act(async () => fireEvent.click(screen.getAllByRole('button', { name: en.law.faq.toLaw }).at(-1) as HTMLElement));
    expect(document.querySelector('[data-law-section="csa-40"]')).not.toBeNull();
  });
});
