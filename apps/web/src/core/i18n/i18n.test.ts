// T-I18N (spec 9): every module's en and bn files have identical, non-empty key sets; core too. Passes with zero modules.
import { describe, expect, it } from 'vitest';
import bn from './core.bn.json';
import en from './core.en.json';
import { currentLang, globBackend, i18n, initialLang, LANG_KEY, setLang } from './index';

type Tree = { [k: string]: unknown };
const keys = (o: Tree, pre = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v as Tree, `${pre}${k}.`) : [`${pre}${k}`])).sort();
const empties = (o: Tree, pre = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? empties(v as Tree, `${pre}${k}.`) : typeof v === 'string' && v.trim() ? [] : [`${pre}${k}`],
  );

const modules = import.meta.glob<Tree>('../../modules/*/i18n/*.json', { eager: true, import: 'default' });
const byModule = new Map<string, Partial<Record<'en' | 'bn', Tree>>>();
for (const [path, json] of Object.entries(modules)) {
  const m = /modules\/([^/]+)\/i18n\/(en|bn)\.json$/.exec(path);
  if (!m) continue;
  byModule.set(m[1], { ...byModule.get(m[1]), [m[2]]: json });
}

describe('T-I18N', () => {
  it('core en and bn have the same non-empty keys, including the shared words', () => {
    expect(keys(bn)).toEqual(keys(en));
    expect(empties(en)).toEqual([]);
    expect(empties(bn)).toEqual([]);
    for (const k of ['next', 'back', 'skip', 'notNow', 'exit', 'delete', 'cancel', 'prototype', 'simulated', 'locked']) {
      expect(en).toHaveProperty(k);
    }
    expect(bn.exit).toBe('দ্রুত বের হন'); // proposal Appendix C
  });

  it.each([...byModule.keys()].map((m) => [m]))('module %s has en and bn with identical, non-empty keys', (m) => {
    const { en: e, bn: b } = byModule.get(m)!;
    expect(e, `${m}/i18n/en.json`).toBeDefined();
    expect(b, `${m}/i18n/bn.json`).toBeDefined();
    expect(keys(b!)).toEqual(keys(e!));
    expect(keys(e!).length).toBeGreaterThan(0);
    expect(empties(e!)).toEqual([]);
    expect(empties(b!)).toEqual([]);
  });

  it('initialises with core words and no module present', () => {
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.t('exit', { lng: 'bn', ns: 'core' })).toBe('দ্রুত বের হন');
    expect(i18n.t('exit', { lng: 'en', ns: 'core' })).toBe('Exit');
  });

  it('a namespace with no module file resolves empty instead of failing', async () => {
    const read = (ns: string) => new Promise((res, rej) => globBackend({}).read('bn', ns, (e, d) => (e ? rej(e) : res(d))));
    await expect(read('nope')).resolves.toEqual({});
    const files = { '../../modules/seal/i18n/bn.json': async () => ({ default: { a: 'ক' } }) };
    const hit = await new Promise((res) => globBackend(files).read('bn', 'seal', (_e, d) => res(d)));
    expect(hit).toEqual({ a: 'ক' });
  });

  it('defaults to bn inside /app and en on /, unless a language was saved', () => {
    localStorage.removeItem(LANG_KEY);
    expect(initialLang('/app')).toBe('bn');
    expect(initialLang('/app/seal')).toBe('bn');
    expect(initialLang('/')).toBe('en');
    expect(initialLang('/apple')).toBe('en');
    localStorage.setItem(LANG_KEY, 'en');
    expect(initialLang('/app')).toBe('en');
    localStorage.setItem(LANG_KEY, 'xx');
    expect(initialLang('/app')).toBe('bn');
    localStorage.removeItem(LANG_KEY);
  });

  it('setLang switches at once, saves dt.lang and sets html[lang]', async () => {
    await setLang('bn');
    expect(currentLang()).toBe('bn');
    expect(document.documentElement.lang).toBe('bn');
    expect(localStorage.getItem(LANG_KEY)).toBe('bn');
    await setLang('en');
    expect(document.documentElement.lang).toBe('en');
    expect(i18n.t('skip')).toBe('Skip');
  });
});
