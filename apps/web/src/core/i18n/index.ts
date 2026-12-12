// i18n (FR-1.3, spec 4.3): shared words in the bundled `core` namespace; each module's strings load lazily as a
// namespace named after its folder (`useTranslation('seal')`). Works with zero modules. No detector, no remote backend.
import i18next, { type BackendModule, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Lang } from '../contracts';
import bn from './core.bn.json';
import en from './core.en.json';

/** localStorage key for the chosen language. */
export const LANG_KEY = 'dt.lang';
/** The two languages; Bangla first. */
export const LANGS: readonly Lang[] = ['bn', 'en'];

type Loader = () => Promise<{ default: ResourceKey }>;
const moduleFiles = import.meta.glob<{ default: ResourceKey }>('../../modules/*/i18n/*.json');

/** Finds the lazy loader of `modules/<ns>/i18n/<lang>.json`, or undefined if that module or file does not exist. */
function loaderFor(files: Record<string, Loader>, lang: string, ns: string): Loader | undefined {
  return files[`../../modules/${ns}/i18n/${lang}.json`];
}

/** i18next backend that reads module JSON through Vite's lazy glob. A missing namespace resolves empty, never throws. */
export function globBackend(files: Record<string, Loader> = moduleFiles): BackendModule {
  return {
    type: 'backend',
    init() {},
    read(lang, ns, cb) {
      const load = loaderFor(files, lang, ns);
      if (!load) return cb(null, {});
      load().then((m) => cb(null, m.default), (err: Error) => cb(err, false));
    },
  };
}

const isLang = (v: unknown): v is Lang => v === 'bn' || v === 'en';

/** The language to start in: the saved choice, else Bangla inside `/app` and English on the public site. */
export function initialLang(pathname = location.pathname): Lang {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LANG_KEY);
  } catch {
    // storage blocked (private mode): fall through to the path default
  }
  if (isLang(saved)) return saved;
  return pathname === '/app' || pathname.startsWith('/app/') ? 'bn' : 'en';
}

/** The shared i18next instance, initialised synchronously so the first render already has the `core` words. */
export const i18n = i18next.createInstance();
void i18n
  .use(globBackend())
  .use(initReactI18next)
  .init({
    lng: initialLang(),
    fallbackLng: 'en',
    supportedLngs: [...LANGS],
    ns: ['core'],
    defaultNS: 'core',
    resources: { en: { core: en }, bn: { core: bn } },
    partialBundledLanguages: true, // core is bundled; module namespaces still go through the backend
    initAsync: false,
    interpolation: { escapeValue: false }, // React escapes
    react: { useSuspense: false }, // pages render at once and re-render when their namespace arrives
    returnNull: false,
  });

/** Mirrors the language onto `<html lang>`, which switches fonts and line-height (tokens.css) and is read by the shells. */
function applyHtmlLang(lang: string) {
  if (typeof document !== 'undefined') document.documentElement.lang = isLang(lang) ? lang : 'en';
}
applyHtmlLang(i18n.language);
i18n.on('languageChanged', applyHtmlLang);

/** The current language. */
export function currentLang(): Lang {
  return isLang(i18n.language) ? i18n.language : 'en';
}

/** Switches the language at once, remembers it in `localStorage['dt.lang']` and sets `<html lang>`. */
export async function setLang(lang: Lang): Promise<void> {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // storage blocked: the switch still works for this page
  }
  await i18n.changeLanguage(lang);
}

/** Every module namespace that has strings (the folder names under modules/ with an i18n file). */
function moduleNamespaces(files: Record<string, Loader> = moduleFiles): string[] {
  return [...new Set(Object.keys(files).map((k) => k.split('/')[3]))];
}

/**
 * Loads every module's strings for the current language once the browser is idle after start-up. Pages render
 * without waiting for their namespace (useSuspense is off), so without this a first visit paints raw keys ("title")
 * until its JSON arrives, visible on slow phones. The files are local and precached; navigation never waits on them.
 */
export function preloadModuleStrings(): void {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
  const run = () => void i18n.loadNamespaces(moduleNamespaces()).catch(() => undefined);
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 2000 });
  else setTimeout(run, 300);
}
preloadModuleStrings();

/** Loads a module namespace ahead of time (for example before a print page renders). */
export function loadNamespace(ns: string): Promise<void> {
  return i18n.loadNamespaces(ns);
}

export default i18n;
