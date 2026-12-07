// S1 `/app/start`: reassurance, language, a privacy tip (proposal 8.2), and the danger question first (FR-2.1).
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Lang } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { Card, ChoiceChips } from '@/core/ui';
import { Step } from '../components/Step';

/** "You are safe here". Yes to danger goes to `/app/danger`; No or Skip goes to the age question. */
export default function StartPage() {
  const { t } = useTranslation(['entry', 'core']);
  const navigate = useNavigate();
  const { lang, setLang, setDanger } = useUi();
  const answer = (danger: boolean) => {
    setDanger(danger); // memory only, never stored
    navigate(danger ? '/app/danger' : '/app/age');
  };
  return (
    <Step title={t('start.title')} subtitle={t('start.reassure')} back={false}>
      <ChoiceChips<Lang>
        label={t('start.langQ')}
        value={lang}
        onChange={(l) => void setLang(l)}
        options={[{ value: 'bn', label: t('core:langBn') }, { value: 'en', label: t('core:langEn') }]}
      />
      <Card className="p-4 text-sm text-muted">{t('start.privacyTip')}</Card>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl text-ink">{t('start.dangerQ')}</h2>
        <ChoiceChips<'yes' | 'no'>
          label={t('start.dangerQ')}
          value={null}
          onChange={(v) => answer(v === 'yes')}
          onSkip={() => answer(false)}
          options={[{ value: 'yes', label: t('yes') }, { value: 'no', label: t('no') }]}
        />
      </section>
    </Step>
  );
}
