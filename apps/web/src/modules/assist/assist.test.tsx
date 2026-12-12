// T-ASSIST and T-EMERGENCY-KW (spec 9.1): every knowledge-base entry is complete in both languages with a source and
// a date; a platform question returns that platform's entry first; every emergency phrase opens the window before any
// answer; an unknown question gets the fallback with helplines; nothing is written or sent.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { i18n, setLang } from '@/core/i18n';
import bn from './i18n/bn.json';
import en from './i18n/en.json';
import { answer, EMERGENCY, ENTRIES, isEmergency } from './lib/assist';
import AssistPage from './pages/AssistPage';

beforeAll(async () => {
  i18n.addResourceBundle('en', 'assist', en);
  i18n.addResourceBundle('bn', 'assist', bn);
  await setLang('en');
});
afterEach(cleanup);

describe('T-ASSIST: the knowledge base', () => {
  it('has entries that are complete in bn and en, each with a source and a check date', () => {
    expect(ENTRIES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(ENTRIES.length);
    for (const e of ENTRIES) {
      expect(e.title.en && e.title.bn, e.id).toBeTruthy();
      expect(e.steps.en.length, e.id).toBeGreaterThan(0);
      expect(e.steps.bn.length, e.id).toBe(e.steps.en.length);
      expect(e.source.trim(), e.id).not.toBe('');
      expect(e.lastVerified, e.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.tags.length, e.id).toBeGreaterThan(0);
    }
  });

  it.each([
    ['How do I report a post on Facebook?', 'en', 'report-facebook'],
    ['ফেসবুকে পোস্টটা কীভাবে রিপোর্ট করব?', 'bn', 'report-facebook'],
    ['They put it in a Telegram channel', 'en', 'report-telegram'],
    ['টেলিগ্রাম গ্রুপে ছড়িয়েছে', 'bn', 'report-telegram'],
    ['someone posted it on instagram', 'en', 'report-instagram'],
    ['The police station refused my complaint', 'en', 'police-refused'],
    ['He wants money on bkash or he will share it', 'en', 'sextortion'],
    ['How can I stop it being uploaded?', 'en', 'stopncii'],
  ] as const)('"%s" returns %s first', (q, lang, id) => {
    const a = answer(q, lang);
    expect(a.kind).toBe('answers');
    if (a.kind === 'answers') expect(a.entries[0].id).toBe(id);
  });

  it('the case boosts entries for its situations and platforms', () => {
    // "share" is a tag of both entries; the case decides which comes first.
    const q = 'they will share it';
    const forThreat = answer(q, 'en', { situations: ['threat_to_share'], platforms: [] });
    const forMoney = answer(q, 'en', { situations: ['money_demand'], platforms: [] });
    expect(forThreat.kind === 'answers' && forThreat.entries[0].id).toBe('threat-to-share');
    expect(forMoney.kind === 'answers' && forMoney.entries[0].id).toBe('sextortion');
  });

  it('an unknown question returns the fallback, never a guess', () => {
    expect(answer('what is the weather like in Sylhet', 'en').kind).toBe('fallback');
    expect(answer('আজকের খেলার স্কোর কত', 'bn').kind).toBe('fallback');
  });
});

describe('T-ASSIST-SEM (merging the meaning-based ranking)', () => {
  it('an entry found only by meaning is answered; the LLM order stands; an empty LLM choice is the fallback', () => {
    const q = 'someone got into my messenger';
    expect(answer(q, 'en', undefined, { llm: false, entries: [{ id: 'accounts', score: 0.07 }] })).toMatchObject({ kind: 'answers', entries: [{ id: 'accounts' }] });
    const llm = answer(q, 'en', undefined, { llm: true, entries: [{ id: 'talk', score: 0.01 }, { id: 'nope', score: 0.2 }] });
    expect(llm.kind === 'answers' && llm.entries.map((e) => e.id)).toEqual(['talk']);
    expect(answer(q, 'en', undefined, { llm: true, entries: [] }).kind).toBe('fallback');
  });

  it('emergency still wins over any ranking', () => {
    expect(answer('I am in danger', 'en', undefined, { llm: true, entries: [{ id: 'talk', score: 1 }] }).kind).toBe('emergency');
  });
});

describe('T-EMERGENCY-KW', () => {
  it('every phrase of the list, in both languages and inside a sentence, is an emergency before any answer', () => {
    for (const k of [...EMERGENCY.en, ...EMERGENCY.bn]) {
      expect(isEmergency(`please ${k.toUpperCase()} now`), k).toBe(true);
      expect(answer(`how do I report on facebook, ${k}`, 'en').kind, k).toBe('emergency');
    }
  });

  it('nothing is written to IndexedDB and nothing is sent', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const idbSpy = vi.spyOn(indexedDB, 'open');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    for (const q of ['facebook report', 'I want to die', 'unknown words here', 'টাকা চাইছে']) answer(q, 'en');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(idbSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('on the screen, an emergency message opens /app/danger instead of answering', async () => {
    render(
      <MemoryRouter initialEntries={['/app/assist']}>
        <Routes>
          <Route path="/app/assist" element={<AssistPage />} />
          <Route path="/app/danger" element={<p>danger window</p>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByTestId('assist-input'), { target: { value: 'I am in danger, he is here' } });
    fireEvent.click(screen.getByTestId('assist-ask'));
    expect(await screen.findByText('danger window')).toBeInTheDocument();
    expect(screen.queryByTestId('assist-answer')).toBeNull();
  });

  it('on the screen, an emergency message is never sent to the API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<MemoryRouter><AssistPage /></MemoryRouter>);
    fireEvent.change(screen.getByTestId('assist-input'), { target: { value: 'আমি বিপদে আছি' } });
    fireEvent.click(screen.getByTestId('assist-ask'));
    await new Promise((r) => setTimeout(r, 0));
    expect(fetchSpy.mock.calls.some(([url]) => String(url).includes('/assist/rank'))).toBe(false);
  });

  it('on the screen, an unknown question shows the helplines with tel: links', async () => {
    render(<MemoryRouter><AssistPage /></MemoryRouter>);
    fireEvent.change(screen.getByTestId('assist-input'), { target: { value: 'what is the score of the cricket match' } });
    fireEvent.click(screen.getByTestId('assist-ask'));
    const fb = await screen.findByTestId('assist-fallback');
    expect(fb.querySelector('a[href="tel:999"]')).not.toBeNull();
    expect(fb.querySelector('a[href="tel:01320000888"]')).not.toBeNull();
  });
});

describe('T-ASSIST-LAW (Law-Mate inside the app)', () => {
  it('shows the law cards with their source; AI is off unless asked; a follow-up carries the earlier turn', async () => {
    const bodies: Record<string, unknown>[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
      if (!String(url).includes('/assist/law')) return new Response('{}', { status: 503 });
      bodies.push(JSON.parse(String(init?.body)));
      const llm = bodies.at(-1)?.llm === true;
      return new Response(JSON.stringify({
        available: true, mode: llm ? 'llm' : 'search', answer: llm ? 'Section 25 covers this [3].' : null, answerable: llm ? true : null,
        cards: [{ id: 'csa-25', title: 'Cyber Security Act s.25', body: 'Sharing without consent.', pen: 'Up to 2 years', refs: [{ n: 3, label: 'CSA 2025' }] }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    render(<MemoryRouter><AssistPage /></MemoryRouter>);
    fireEvent.change(screen.getByTestId('assist-input'), { target: { value: 'someone shared my photo, is it a crime' } });
    fireEvent.click(screen.getByTestId('assist-ask'));
    const law = await screen.findByTestId('assist-law');
    expect(law.textContent).toContain('Cyber Security Act s.25');
    expect(law.textContent).toContain('[3] CSA 2025');
    expect(bodies[0].llm).toBe(false); // no pre-ticked consent
    expect(screen.queryByTestId('assist-ai')).toBeNull();
    fireEvent.change(screen.getByTestId('assist-input'), { target: { value: 'and the penalty' } });
    fireEvent.click(screen.getByTestId('assist-ask'));
    await screen.findAllByTestId('assist-law');
    await new Promise((r) => setTimeout(r, 0));
    expect(bodies[1].history).toEqual([{ q: 'someone shared my photo, is it a crime', a: null }]);
    vi.restoreAllMocks();
  });
});
