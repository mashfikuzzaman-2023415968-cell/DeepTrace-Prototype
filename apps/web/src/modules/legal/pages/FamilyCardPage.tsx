// /app/family-card (FR-6.4, U6): one printable page for the family, in large Bangla with English under each line.
// It stays Bangla even when the app is in English: it is made to be handed to a Bangla-speaking family (proposal 9.2).
import { Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, PageHeader } from '@/core/ui';
import { Page } from '../components/bits';
import bn from '../i18n/bn.json';
import en from '../i18n/en.json';
import '../print.css';

type Key = keyof typeof bn.family;

/** One line of the card: Bangla large, English small beneath. Read from the JSON files so both always appear. */
function Line({ k, big }: { k: Key; big?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <p lang="bn" className={big ? 'font-display text-[28px] font-semibold leading-snug text-ink md:text-[36px]' : 'font-ui text-xl text-ink'}>
        {bn.family[k]}
      </p>
      <p lang="en" className="font-ui text-sm text-muted">{en.family[k]}</p>
    </div>
  );
}

/** `/app/family-card`. */
export default function FamilyCardPage() {
  const { t } = useTranslation('legal');
  return (
    <Page>
      <PageHeader title={t('family.title')} subtitle={t('family.note')} />
      <article data-testid="family-card" className="legal-print flex flex-col gap-5 rounded-card border border-edge bg-surface p-5 md:p-8">
        <Line k="title" />
        <Line k="lead" big />
        <Line k="notFault" big />
        <section className="flex flex-col gap-3 border-t border-line pt-4">
          <Line k="doTitle" />
          <Line k="do1" />
          <Line k="do2" />
          <Line k="do3" />
        </section>
        <section className="flex flex-col gap-3 border-t border-line pt-4">
          <Line k="help" />
          <Line k="law" />
        </section>
      </article>
      <Button onClick={() => window.print()} block className="sm:w-auto sm:self-start">
        <Printer aria-hidden size={18} />
        {t('family.print')}
      </Button>
    </Page>
  );
}
