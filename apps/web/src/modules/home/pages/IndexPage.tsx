// `/`: the public homepage, sections of spec 7 in order, plus the belief and abuse bands (CP-12). English by default unless a language was chosen.
import { useTranslation } from 'react-i18next';
import { AbuseCards } from '../components/AbuseCards';
import { SelectedWorkflow } from '../components/SelectedWorkflow';
import { BeliefSection } from '../components/BeliefSection';
import { CtaBand } from '../components/CtaBand';
import { Faq } from '../components/Faq';
import { HeroImageCard } from '../components/HeroImageCard';
import { HighlightsCarousel } from '../components/HighlightsCarousel';
import { HowItWorks } from '../components/HowItWorks';
import { InstitutionOffer } from '../components/InstitutionOffer';
import { LawHub } from '../components/LawHub';
import { LawMateDock } from '../components/LawMateDock';
import { LawMateProvider } from '../components/LawMateContext';
import { LoopSteps } from '../components/LoopSteps';
import { NumbersBand } from '../components/NumbersBand';
import { Promises } from '../components/Promises';
import { SiteFooter } from '../components/SiteFooter';
import { SiteNav } from '../components/SiteNav';
import { SpreadMiniMap } from '../components/SpreadMiniMap';
import { ValueTabs } from '../components/ValueTabs';

/** The homepage. Waits for the `home` strings so no raw keys flash on first load. */
export default function IndexPage() {
  const { ready } = useTranslation('home');
  if (!ready) return null;
  return (
    // One Law-Mate for the whole page: the floating Guardian Orb and Know the law share its chat (in memory only).
    <LawMateProvider>
    <div className="min-h-svh overflow-x-clip bg-paper">
      <SiteNav />
      <main>
        <HeroImageCard />
        <BeliefSection />
        <SelectedWorkflow />
        <HighlightsCarousel />
        <NumbersBand />
        <AbuseCards />
        <HowItWorks />
        <SpreadMiniMap />
        <LoopSteps />
        <LawHub />
        <Promises />
        <ValueTabs />
        <InstitutionOffer />
        <Faq />
        <CtaBand />
      </main>
      <SiteFooter />
      <LawMateDock />
    </div>
    </LawMateProvider>
  );
}
