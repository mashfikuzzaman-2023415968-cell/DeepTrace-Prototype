// /app/authorisation (FR-8.5, R12): the CSA s.40 written-authorisation template. Blanks only: no name is typed into
// the phone, the paper is filled in by hand, and a lawyer checks it before use (proposal Appendix A item 2).
import { Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, PageHeader } from '@/core/ui';
import { Page } from '../components/bits';
import '../print.css';

/** `/app/authorisation`. */
export default function AuthorisationPage() {
  const { t } = useTranslation('legal');
  return (
    <Page>
      <PageHeader title={t('auth.title')} subtitle={t('auth.intro')} />
      <article className="legal-print flex flex-col gap-6 rounded-card border border-edge bg-surface p-5 font-ui text-base leading-relaxed text-ink md:p-8">
        <h2 className="font-display text-xl font-semibold">{t('auth.title')}</h2>
        <p className="break-words">{t('auth.body')}</p>
        <p>{t('auth.date')}</p>
        <div className="grid gap-8 pt-6 sm:grid-cols-2">
          <p className="border-t border-ink pt-2 text-sm">{t('auth.signSelf')}</p>
          <p className="border-t border-ink pt-2 text-sm">{t('auth.signHelper')}</p>
        </div>
        <p className="text-sm text-muted">{t('auth.check')}</p>
      </article>
      <Button onClick={() => window.print()} block className="sm:w-auto sm:self-start">
        <Printer aria-hidden size={18} />
        {t('auth.print')}
      </Button>
    </Page>
  );
}
