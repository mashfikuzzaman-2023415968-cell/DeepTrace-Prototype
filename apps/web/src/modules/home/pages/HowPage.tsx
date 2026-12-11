// `/how-it-works`: the journey from the first safe screen to follow-up, then the spread map and the re-spread loop.
import { useTranslation } from 'react-i18next';
import { HowItWorks } from '../components/HowItWorks';
import { PAGE } from '../components/layout';
import { LoopSteps } from '../components/LoopSteps';
import { PageIntro, SiteShell } from '../components/SiteShell';
import { SpreadMiniMap } from '../components/SpreadMiniMap';

/** The How it works page. */
export default function HowPage() {
  const { t, ready } = useTranslation('home');
  if (!ready) return null;
  return (
    <SiteShell title={t('page.how.title')}>
      <div className={PAGE}>
        <PageIntro title={t('page.how.title')} intro={t('page.how.intro')} />
        <HowItWorks />
        <SpreadMiniMap />
        <LoopSteps />
      </div>
    </SiteShell>
  );
}
