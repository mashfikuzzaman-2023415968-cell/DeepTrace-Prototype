// How it works (proposal 6.2): seven steps, each with the real app screen (fictional scenario S1), a concrete example
// and a way to see it. The first two open in the app as they are; the rest need a case, so they go to the presenter
// launcher, which loads a fictional one, and say so.
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { num } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import s1 from '../assets/screens/s1.webp';
import s2 from '../assets/screens/s2.webp';
import s3 from '../assets/screens/s3.webp';
import s4 from '../assets/screens/s4.webp';
import s5 from '../assets/screens/s5.webp';
import s6 from '../assets/screens/s6.webp';
import s7 from '../assets/screens/s7.webp';
import { HOW_LIVE, HOW_STEPS } from '../content';
import { ButtonLink } from './ButtonLink';
import { PhoneFrame } from './PhoneFrame';

const SCREENS: Record<(typeof HOW_STEPS)[number], string> = { s1, s2, s3, s4, s5, s6, s7 };

/** The seven steps as a numbered journey. */
export function HowItWorks() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <ol data-section="how" className="flex max-w-5xl flex-col">
      {HOW_STEPS.map((s, i) => {
        const live = HOW_LIVE[s];
        return (
          <li key={s} data-step={s} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[3rem_minmax(0,1fr)_auto] md:gap-x-8">
            <span aria-hidden="true" className="relative flex justify-center">
              {i < HOW_STEPS.length - 1 && <span className="absolute bottom-0 top-11 w-px bg-line" />}
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-primary bg-primary-soft font-ui text-base font-semibold text-primary">
                {num(i + 1, lang)}
              </span>
            </span>
            <div className="flex flex-col gap-3 pb-12 pt-1.5">
              <h2 className="font-display text-[22px] font-semibold leading-tight text-ink md:text-[26px]">{t(`how.${s}.title`)}</h2>
              <p className="max-w-read text-base text-muted md:text-lg">{t(`how.${s}.body`)}</p>
              <div className="max-w-read border-l-2 border-primary pl-4">
                <p className="text-sm font-semibold text-primary">{t('page.how.example')}</p>
                <p className="text-base text-ink">{t(`page.how.${s}`)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                {live ? (
                  <ButtonLink to={live} look="outline">{t('page.how.try')}<ArrowRight aria-hidden size={18} /></ButtonLink>
                ) : (
                  <>
                    <ButtonLink to="/demo" look="outline">{t('page.how.demo')}<ArrowRight aria-hidden size={18} /></ButtonLink>
                    <span className="text-sm text-muted">{t('page.how.demoNote')}</span>
                  </>
                )}
              </div>
            </div>
            <PhoneFrame src={SCREENS[s]} alt={t(`how.${s}.alt`)} className="mb-12 hidden md:block md:w-40 lg:w-44" />
          </li>
        );
      })}
    </ol>
  );
}
