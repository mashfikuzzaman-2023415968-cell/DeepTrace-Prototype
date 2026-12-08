// /app/law/:cardId (FR-6.1): one law card with its citation, last-verified date, staleness chip and the legal-aid line.
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, date, PageHeader } from '@/core/ui';
import { Disclaimer, LinkButton, Page, StaleChip } from '../components/bits';
import { useLang } from '../lib/lang';
import { cardById } from '../lib/data';

/** `/app/law/:cardId`. An unknown id shows a calm "not found" with a way back, never a crash. */
export default function LawCardIdPage() {
  const { t } = useTranslation('legal');
  const lang = useLang();
  const navigate = useNavigate();
  const { cardId = '' } = useParams();
  const card = cardById(cardId);

  if (!card) {
    return (
      <Page>
        <PageHeader title={t('law.notFound')} onBack={() => navigate('/app/law')} />
        <LinkButton to="/app/law" variant="secondary" className="self-start">{t('law.back')}</LinkButton>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader title={card.title[lang]} subtitle={card.citation} onBack={() => navigate('/app/law')} />
      <div className="flex flex-wrap items-center gap-2 font-ui text-sm text-muted">
        <span>{t('law.verified', { d: date(card.last_verified, lang) })}</span>
        <StaleChip lastVerified={card.last_verified} />
      </div>
      <Card className="flex flex-col gap-2 p-4 md:p-5">
        <h2 className="font-display text-xl font-semibold text-ink">{t('law.means')}</h2>
        <p className="font-ui text-base text-ink">{card.means[lang]}</p>
      </Card>
      <Card className="flex flex-col gap-2 p-4 md:p-5">
        <h2 className="font-display text-xl font-semibold text-ink">{t('law.todo')}</h2>
        <p className="font-ui text-base text-ink">{card.todo[lang]}</p>
      </Card>
      <Disclaimer />
      <LinkButton to="tel:16699" block>
        <Phone aria-hidden size={18} />
        {t('law.askLawyer')}
      </LinkButton>
      {card.id === 'csa-40' && (
        <LinkButton to="/app/authorisation" variant="secondary" block>{t('law.authorisation')}</LinkButton>
      )}
    </Page>
  );
}
