// `/law`: the law cards and the routing rules of the legal module, on the public site. Same text as the app, same
// sources: nothing is summarised again here. A card says what the law says; it never predicts a case's outcome.
import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { CARDS, RULES, type LawCard } from '@/modules/legal/lib/data';
import { date, num, Tabs, TextInput } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { PAGE } from '../components/layout';
import { PageIntro, SiteShell } from '../components/SiteShell';

/** One law card as a ruled article (no box): citation, title, what it means, what you can do. */
function CardArticle({ c }: { c: LawCard }) {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <article id={`card-${c.id}`} data-card={c.id} className="flex scroll-mt-24 flex-col gap-3 border-t border-line py-8 first:border-t-0 first:pt-0">
      <p className="text-sm font-semibold text-primary">{c.citation}</p>
      <h2 className="font-display text-[22px] font-semibold leading-tight text-ink md:text-[26px]">{c.title[lang]}</h2>
      <p className="max-w-read text-base text-ink md:text-lg">{c.means[lang]}</p>
      <div className="max-w-read rounded-card bg-primary-soft p-4">
        <p className="text-sm font-semibold text-primary">{t('page.law.todo')}</p>
        <p className="text-base text-ink">{c.todo[lang]}</p>
      </div>
      <p className="text-sm text-muted">{t('page.law.checked', { date: date(c.last_verified, lang, { month: 'long', year: 'numeric' }) })} · {t('law.disclaimer')}</p>
    </article>
  );
}

/** The searchable cards, with a contents list on laptops. */
function Cards() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return CARDS;
    return CARDS.filter((c) => [c.citation, c.title[lang], c.means[lang], c.todo[lang]].some((s) => s.toLowerCase().includes(needle)));
  }, [q, lang]);

  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-labelledby="contents-title" className="hidden lg:block">
        <div className="sticky top-24 flex flex-col gap-2">
          <h2 id="contents-title" className="text-sm font-semibold text-muted">{t('page.law.contents')}</h2>
          <ul className="flex flex-col border-l border-line">
            {shown.map((c) => (
              <li key={c.id}>
                <a href={`#card-${c.id}`} className="-ml-px flex min-h-11 items-center border-l-2 border-transparent py-1.5 pl-3 text-sm leading-snug text-ink hover:border-primary hover:text-primary">
                  {c.title[lang]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="flex min-w-0 flex-col gap-6">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="flex max-w-read flex-col gap-2">
          <label htmlFor="law-q" className="text-base font-semibold text-ink">{t('page.law.search')}</label>
          <div className="relative">
            <Search aria-hidden size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <TextInput id="law-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('page.law.searchHint')} autoComplete="off" className="pl-10" />
          </div>
          <p aria-live="polite" className="text-sm text-muted">{t('page.law.count', { n: num(shown.length, lang), total: num(CARDS.length, lang) })}</p>
        </form>
        {shown.length ? (
          <div className="flex flex-col">{shown.map((c) => <CardArticle key={c.id} c={c} />)}</div>
        ) : (
          <p className="max-w-read rounded-card border border-line bg-surface p-5 text-base text-ink">{t('page.law.none', { q: q.trim() })}</p>
        )}
      </div>
    </div>
  );
}

/** The rules table R1 to R16: a table from 768 px, a list of rows on a phone. */
function Routes() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-read text-base text-muted">{t('page.law.routesIntro')}</p>
      <p className="text-sm text-muted">{t('page.law.status', { v: RULES.version })}</p>
      <table className="w-full border-collapse text-left">
        <thead className="sr-only md:not-sr-only">
          <tr className="border-b border-edge text-sm text-muted">
            <th scope="col" className="py-2 pr-4 font-semibold">{t('page.law.rule')}</th>
            <th scope="col" className="py-2 pr-4 font-semibold">{t('page.law.then')}</th>
            <th scope="col" className="py-2 pr-4 font-semibold">{t('page.law.why')}</th>
            <th scope="col" className="py-2 font-semibold">{t('page.law.source')}</th>
          </tr>
        </thead>
        <tbody>
          {RULES.rules.map((r) => (
            <tr key={r.id} data-rule={r.id} className="flex flex-col gap-1 border-b border-line py-4 align-top md:table-row md:py-0">
              <th scope="row" className="font-semibold tabular-nums text-primary md:py-4 md:pr-4">{r.id}</th>
              <td className="text-base text-ink md:py-4 md:pr-4">{r.then[lang]}</td>
              <td className="text-base text-muted md:py-4 md:pr-4">{r.why[lang]}</td>
              <td className="whitespace-nowrap text-sm text-muted md:py-4">{r.ref}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The Law and reporting guidance page. */
export default function LawPage() {
  const { t, ready } = useTranslation('home');
  const { hash } = useLocation();
  useEffect(() => {
    // A link such as /law#card-csa-2 lands on that card (the router does not scroll to hashes).
    if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [ready, hash]);
  if (!ready) return null;
  return (
    <SiteShell title={t('page.law.title')}>
      <div className={PAGE}>
        <PageIntro title={t('page.law.title')} intro={t('page.law.intro')}>
          <p className="max-w-read border-l-2 border-primary pl-4 text-base font-semibold text-ink">{t('page.law.guidance')}</p>
        </PageIntro>
        <Tabs
          label={t('page.law.title')}
          defaultValue="cards"
          tabs={[
            { value: 'cards', label: t('page.law.tabCards'), content: <Cards /> },
            { value: 'routes', label: t('page.law.tabRoutes'), content: <Routes /> },
          ]}
        />
      </div>
    </SiteShell>
  );
}
