// Section 5, how it works (proposal 6.2): the 7 steps as a vertical timeline at every width (the cut-line choice:
// no sticky stepper), each beside the real app screen for that step (fictional scenario S1).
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
import { HOW_STEPS } from '../content';
import { FingerprintDemo } from './FingerprintDemo';
import { Item, Stagger } from './Stagger';
import { PhoneFrame } from './PhoneFrame';
import { Section } from './Section';

const SCREENS: Record<(typeof HOW_STEPS)[number], string> = { s1, s2, s3, s4, s5, s6, s7 };

/** The seven-step timeline. */
export function HowItWorks() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  return (
    <Section id="how" title={t('how.title')} intro={t('how.intro')}>
      <Stagger as="ol" className="relative flex flex-col gap-8 border-l-2 border-primary-soft pl-6 md:ml-4 md:pl-10">
        {HOW_STEPS.map((s, i) => (
          <Item key={s} lift={false} className="relative flex items-start gap-4 md:gap-8">
            <span
              aria-hidden="true"
              className="absolute -left-[43px] top-0 flex h-9 w-9 items-center justify-center rounded-full bg-primary font-ui text-base font-semibold text-surface md:-left-[59px]"
            >
              {num(i + 1, lang)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1 md:max-w-xl">
              <h3 className="font-display text-[19px] font-semibold text-ink md:text-[22px]">{t(`how.${s}.title`)}</h3>
              <p className="max-w-xl text-base text-muted">{t(`how.${s}.body`)}</p>
            </div>
            <PhoneFrame src={SCREENS[s]} alt={t(`how.${s}.alt`)} className="hidden xs:block" />
          </Item>
        ))}
      </Stagger>
      <FingerprintDemo />
    </Section>
  );
}
