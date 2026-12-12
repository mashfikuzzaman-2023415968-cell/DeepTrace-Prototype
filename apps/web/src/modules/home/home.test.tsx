// The homepage render test: all 14 sections (the six-step section added in P6), a [n] source under every figure (except our "0" design rule),
// prices marked hypothesis, Request a pilot as mailto:, the toggle swaps the h1, /help puts 999 first.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { i18n, setLang } from '@/core/i18n';
import { SECTION_IDS } from './content';
import bn from './i18n/bn.json';
import en from './i18n/en.json';
import HelpPage from './pages/HelpPage';
import IndexPage from './pages/IndexPage';

beforeAll(async () => {
  // jsdom has neither matchMedia nor IntersectionObserver; framer-motion asks for both.
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } } as unknown as typeof IntersectionObserver;
  i18n.addResourceBundle('en', 'home', en);
  i18n.addResourceBundle('bn', 'home', bn);
  await setLang('en');
});
afterEach(async () => {
  cleanup();
  await setLang('en');
});

const page = (el: React.ReactElement) => render(<MemoryRouter>{el}</MemoryRouter>);

describe('home: /', () => {
  it('renders the 14 sections in order, the six steps and A-F included', () => {
    const { container } = page(<IndexPage />);
    const found = [...container.querySelectorAll('[data-section]')].map((e) => e.getAttribute('data-section'));
    expect(found).toEqual([...SECTION_IDS]);
    expect(container.querySelectorAll('[data-testid=selected-steps] > li')).toHaveLength(6);
    expect(container.querySelectorAll('[data-testid=selected-ideas] > li')).toHaveLength(6);
  });

  it('every figure carries a proposal source, except the design rule', () => {
    const { container } = page(<IndexPage />);
    const figures = [...container.querySelectorAll<HTMLElement>('[data-figure]')];
    expect(figures.map((f) => f.dataset.figure)).toEqual(['report', 'helpline', 'tribunal', 'pcsw', 'zero']);
    for (const f of figures) {
      if (f.dataset.figure === 'zero') expect(f.textContent).toContain(en.num.designRule);
      else expect(f.querySelector('[data-source]'), f.dataset.figure).not.toBeNull();
    }
  });

  it('every price says hypothesis, and Request a pilot is a mailto: link', () => {
    const { container } = page(<IndexPage />);
    for (const card of container.querySelectorAll<HTMLElement>('[data-price]')) {
      expect(within(card).getByText(en.inst.hypothesis)).toBeTruthy();
    }
    expect(screen.getByRole('link', { name: en.inst.request }).getAttribute('href')).toMatch(/^mailto:/);
  });

  it('the language toggle swaps the h1', async () => {
    page(<IndexPage />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(en.hero.title);
    await act(async () => fireEvent.click(screen.getAllByRole('button', { name: 'বাংলা' })[0]));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(bn.hero.title);
  });
});

describe('home: /help', () => {
  it('999 comes first, as a tel: link', () => {
    const { container } = page(<HelpPage />);
    const tels = [...container.querySelectorAll('main a[href^="tel:"]')].map((a) => a.getAttribute('href'));
    expect(tels[0]).toBe('tel:999');
    expect(tels).toContain('tel:16236');
  });
});
