// /app/services (FR-8.1, proposal 10.6): the directory. Each entry shows its owner, hours, cost, last check and
// phone-verified state; a number appears only if the proposal gives it, otherwise the service is listed by name.
import { BadgeCheck, CircleHelp, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, date, num, PageHeader, StatusBadge } from '@/core/ui';
import { LinkButton, Page, StaleChip } from '../components/bits';
import { useLang } from '../lib/lang';
import { SERVICES, type Service } from '../lib/data';

/** `/app/services`. */
export default function ServicesPage() {
  const { t } = useTranslation('legal');
  return (
    <Page>
      <PageHeader title={t('services.title')} subtitle={t('services.subtitle')} />
      <ul className="flex flex-col gap-3">
        {SERVICES.map((s) => (
          <li key={s.id}>
            <ServiceCard s={s} />
          </li>
        ))}
      </ul>
    </Page>
  );
}

/** One directory entry. */
function ServiceCard({ s }: { s: Service }) {
  const { t } = useTranslation('legal');
  const lang = useLang();
  return (
    <Card data-testid={`service-${s.id}`} className="flex flex-col gap-3 p-4 md:p-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-lg font-semibold leading-snug text-ink md:text-xl">{s.name[lang]}</h2>
        <p className="font-ui text-base text-ink">{s.what[lang]}</p>
      </div>
      {s.number ? (
        // tel: keeps ASCII digits; the label shows them in the reader's script.
        <LinkButton to={`tel:${s.number}`} block className="sm:w-auto sm:self-start">
          <Phone aria-hidden size={18} />
          {t('services.call', { n: num(Number(s.number), lang, { useGrouping: false, minimumIntegerDigits: s.number.length }) })}
        </LinkButton>
      ) : (
        !s.url && <p className="font-ui text-sm text-muted">{t('services.nameOnly')}</p>
      )}
      {(s.email || s.url) && (
        <div className="flex flex-wrap gap-2">
          {s.email && <LinkButton to={`mailto:${s.email}`} variant="secondary" className="break-all">{s.email}</LinkButton>}
          {s.url && <LinkButton to={s.url} variant="secondary">{t('services.website')}</LinkButton>}
        </div>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-ui text-sm">
        <dt className="text-muted">{t('services.hours')}</dt>
        <dd className="text-ink">{s.hours[lang]}</dd>
        <dt className="text-muted">{t('services.cost')}</dt>
        <dd className="text-ink">{s.cost[lang]}</dd>
      </dl>
      <div className="flex flex-wrap items-center gap-2 font-ui text-sm text-muted">
        <span>
          {t('services.checked', { d: date(s.last_verified, lang) })} · {s.owner} · {s.ref}
        </span>
        {s.phone_verified ? (
          <StatusBadge tone="success" icon={<BadgeCheck aria-hidden size={14} />}>{t('services.phoneVerified')}</StatusBadge>
        ) : (
          <StatusBadge tone="neutral" icon={<CircleHelp aria-hidden size={14} />}>{t('services.notPhoneVerified')}</StatusBadge>
        )}
        <StaleChip lastVerified={s.last_verified} />
      </div>
    </Card>
  );
}
