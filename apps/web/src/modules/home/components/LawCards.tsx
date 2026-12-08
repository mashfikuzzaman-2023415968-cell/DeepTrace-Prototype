// Section 8, built on Bangladesh law (proposal 9.1, 9.5): four cards, each with its source and the
// "legal information, not legal advice" line.
import { Scale } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LAWS } from '../content';
import { Section } from './Section';
import { Source } from './Source';

/** The four law cards: 1 column on a phone, 2 by 2 on desktop. */
export function LawCards() {
  const { t } = useTranslation('home');
  return (
    <Section id="law" title={t('law.title')} intro={t('law.disclaimer')}>
      <ul className="grid gap-4 md:grid-cols-2">
        {LAWS.map((l) => (
          <li key={l.id} data-law={l.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5 shadow-soft">
            <h3 className="flex items-start gap-2 font-display text-[19px] font-semibold text-ink md:text-[22px]">
              <Scale aria-hidden size={22} className="mt-1 shrink-0 text-primary" />
              {t(`law.${l.id}.name`)}
            </h3>
            <p className="text-base text-ink">{t(`law.${l.id}.what`)}</p>
            <div className="rounded-input bg-primary-soft p-3">
              <p className="text-sm font-semibold text-primary">{t('law.meaning')}</p>
              <p className="text-base text-ink">{t(`law.${l.id}.means`)}</p>
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <Source n={l.ref} />
              <span className="text-sm text-muted">{t('law.disclaimer')}</span>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
