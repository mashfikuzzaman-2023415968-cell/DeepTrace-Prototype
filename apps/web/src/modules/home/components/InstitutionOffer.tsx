// Section 11, for institutions (proposal 13.1, 17.1, 18.7): free for survivors, paid by institutions. Every price
// is a hypothesis and says so. "Request a pilot" is a mailto: link: no form, no backend.
import { useTranslation } from 'react-i18next';
import { num, StatusBadge } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { PILOT_EMAIL } from '../contact';
import { BREAK_EVEN, PILOT_DAYS, PRICES } from '../content';
import { ButtonLink } from './ButtonLink';
import { Item, Stagger } from './Stagger';
import { Section } from './Section';

/** The pricing hypotheses, the break-even target and the pilot request. */
export function InstitutionOffer() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const mailto = `mailto:${PILOT_EMAIL}?subject=${encodeURIComponent(t('inst.subject'))}`;
  return (
    <Section id="institutions" title={t('inst.title')} intro={t('inst.model')}>
      <p className="text-lg font-semibold text-ink">{t('inst.pilot', { days: num(PILOT_DAYS, lang) })}</p>
      <Stagger className="grid gap-4 md:grid-cols-3">
        {PRICES.map((p) => (
          <Item key={p.id} data-price={p.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5 shadow-soft">
            <StatusBadge tone="warn" className="self-start">{t('inst.hypothesis')}</StatusBadge>
            <h3 className="font-display text-[19px] font-semibold text-ink md:text-[22px]">{t(`inst.${p.id}.name`)}</h3>
            <p className="font-display text-3xl font-bold text-primary">
              {t('inst.perYear', { amount: num(p.lakh, lang, { minimumFractionDigits: p.lakh < 10 ? 1 : 0 }) })}
            </p>
            <p className="text-base text-muted">{t(`inst.${p.id}.body`)}</p>
          </Item>
        ))}
      </Stagger>
      <p className="text-base text-ink">
        {t('inst.breakeven', {
          rmg: num(BREAK_EVEN.rmg, lang), uni: num(BREAK_EVEN.uni, lang),
          ngo: num(BREAK_EVEN.ngo, lang), total: num(BREAK_EVEN.totalLakh, lang),
        })}
      </p>
      <p className="text-base font-semibold text-primary">{t('inst.never')}</p>
      <ButtonLink href={mailto} className="w-full sm:w-auto sm:self-start">{t('inst.request')}</ButtonLink>
    </Section>
  );
}
