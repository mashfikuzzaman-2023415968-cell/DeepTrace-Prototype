// Section 5, how it works (proposal 6.2): the 7 steps as a vertical timeline at every width (the cut-line choice:
// no sticky stepper), each with a phone placeholder until the real S1 screenshots arrive in P4.
import { useTranslation } from 'react-i18next';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { HOW_STEPS } from '../content';
import { PhoneFrame } from './PhoneFrame';
import { Section } from './Section';

/** The seven-step timeline. */
export function HowItWorks() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <Section id="how" title={t('how.title')} intro={t('how.intro')}>
      <ol className="relative flex flex-col gap-8 border-l-2 border-primary-soft pl-6 md:ml-4 md:pl-10">
        {HOW_STEPS.map((s, i) => (
          <li key={s} className="relative flex items-start gap-4 md:gap-8">
            <span
              aria-hidden="true"
              className="absolute -left-[43px] top-0 flex h-9 w-9 items-center justify-center rounded-full bg-primary font-ui text-base font-semibold text-surface md:-left-[59px]"
            >
              {num(i + 1, lang)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
              <h3 className="font-display text-[19px] font-semibold text-ink md:text-[22px]">{t(`how.${s}.title`)}</h3>
              <p className="max-w-xl text-base text-muted">{t(`how.${s}.body`)}</p>
            </div>
            <PhoneFrame className="hidden xs:flex" />
          </li>
        ))}
      </ol>
    </Section>
  );
}
