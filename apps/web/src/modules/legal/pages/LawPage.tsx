// /app/law (FR-6.1): the plain-language law cards; the ones behind the person's own plan come first.
import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { caseStore } from '@/core/store';
import { PageHeader } from '@/core/ui';
import { Disclaimer, Page, StaleChip } from '../components/bits';
import { useLang } from '../lib/lang';
import { CARDS, type LawCard } from '../lib/data';
import { LayeredPages } from '@/core/graphics';

/** `/app/law`. */
export default function LawPage() {
  const { t } = useTranslation('legal');
  const [mine, setMine] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    caseStore
      .getPlan()
      .then((p) => live && setMine(p?.legalCardIds ?? []))
      .catch(() => {
        // no case or locked: every card is still readable, just without "for your situation"
      });
    return () => {
      live = false;
    };
  }, []);

  const forYou = CARDS.filter((c) => mine.includes(c.id));
  const rest = CARDS.filter((c) => !mine.includes(c.id));
  return (
    <Page>
      <PageHeader title={t('law.title')} subtitle={t('law.subtitle')} art={<LayeredPages className="h-full w-full" />} />
      <Disclaimer />
      {forYou.length > 0 && <CardList title={t('law.forYou')} cards={forYou} />}
      <CardList title={forYou.length > 0 ? t('law.all') : null} cards={rest} />
    </Page>
  );
}

/** A titled list of law cards, each a 44 px+ row linking to its page. */
function CardList({ title, cards }: { title: string | null; cards: LawCard[] }) {
  const lang = useLang();
  return (
    <section className="flex flex-col gap-2">
      {title && <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>}
      <ul className="flex flex-col gap-2">
        {cards.map((c) => (
          <li key={c.id}>
            <Link
              to={`/app/law/${c.id}`}
              className="flex min-h-11 items-center gap-3 rounded-card bg-surface p-4 shadow-soft transition-colors hover:bg-primary-soft"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-display text-lg font-semibold leading-snug text-ink">{c.title[lang]}</span>
                <span className="font-ui text-sm text-muted">{c.citation}</span>
                <StaleChip lastVerified={c.last_verified} />
              </span>
              <ChevronRight aria-hidden size={20} className="shrink-0 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
