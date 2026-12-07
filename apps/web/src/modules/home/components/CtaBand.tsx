// Section 12b, the closing band: "You do not have to do this alone", Start privately and Get help now.
import { useTranslation } from 'react-i18next';
import { ButtonLink } from './ButtonLink';
import { KanthaPattern } from './KanthaPattern';

/** The dark-green band before the footer. Part of the FAQ section in the 13-section count. */
export function CtaBand() {
  const { t } = useTranslation('home');
  return (
    <div className="px-2 md:px-4">
      <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-hero bg-primary">
        <KanthaPattern className="absolute inset-0 h-full w-full opacity-20" />
        <div className="relative mx-auto flex max-w-site flex-col gap-4 px-5 py-14 text-surface md:px-12 md:py-20">
          <h2 className="font-display text-[30px] font-bold leading-tight md:text-[44px]">{t('cta.title')}</h2>
          <p className="text-lg text-primary-soft">{t('cta.body')}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink to="/app" look="light" className="w-full sm:w-auto">{t('nav.start')}</ButtonLink>
            <ButtonLink to="/help" look="outlineLight" className="w-full sm:w-auto">{t('cta.help')}</ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
