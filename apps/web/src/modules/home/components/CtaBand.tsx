// Section 12b, the closing band: "You do not have to do this alone", Start privately and Get help now, over a
// night photograph of Dhaka with a slow drift and a dark shade so the text keeps its contrast.
import { useTranslation } from 'react-i18next';
import { ButtonLink } from './ButtonLink';
import { Photo, PhotoCredit } from './Photo';

const FILE = 'dhaka-skyline-night.webp';

/** The photo band before the footer. Part of the FAQ section in the 13-section count. */
export function CtaBand() {
  const { t } = useTranslation('home');
  return (
    <div className="px-3 md:px-6">
      <div className="relative mx-auto max-w-[1280px] overflow-hidden rounded-hero bg-night">
        <div aria-hidden="true" className="absolute inset-0">
          <Photo file={FILE} kenBurns />
          <div className="absolute inset-0" style={{ background: 'color-mix(in srgb, var(--night) 62%, transparent)' }} />
        </div>
        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 px-5 py-20 text-center text-surface md:py-32">
          <h2 className="font-display text-[34px] font-bold leading-tight md:text-[56px]">{t('cta.title')}</h2>
          <p className="text-lg text-primary-soft md:text-xl">{t('cta.body')}</p>
          <div className="flex w-full flex-col justify-center gap-3 pt-2 sm:w-auto sm:flex-row">
            <ButtonLink to="/app" look="light" className="w-full sm:w-auto">{t('nav.start')}</ButtonLink>
            <ButtonLink to="/help" look="outlineLight" className="w-full sm:w-auto">{t('cta.help')}</ButtonLink>
          </div>
        </div>
        <PhotoCredit file={FILE} className="absolute bottom-3 right-4 text-primary-soft" />
      </div>
    </div>
  );
}
