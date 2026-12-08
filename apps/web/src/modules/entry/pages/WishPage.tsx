// S4 `/app/wish`: "What do you want first?" (FR-2.4). The tap order is the priority order.
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Wish } from '@/core/contracts';
import { Button, ChoiceChips } from '@/core/ui';
import { Step } from '../components/Step';
import { useIntake } from '../lib/useIntake';

const WISHES: Wish[] = ['remove', 'keep_proof', 'talk', 'police', 'not_sure'];

/** Wishes in tap order, plus "I am not ready to decide" (rule R11). Next saves and opens the hub. */
export default function WishPage() {
  const { t } = useTranslation(['entry', 'core']);
  const navigate = useNavigate();
  const { draft, ready, setDraft, save } = useIntake();
  const next = async () => {
    await save(draft);
    navigate('/app/home');
  };
  return (
    <Step
      title={t('wish.title')}
      subtitle={t('wish.sub')}
      actions={<Button block disabled={!ready} onClick={next}>{t('core:next')}</Button>}
    >
      <ChoiceChips<Wish>
        multiple
        label={t('wish.q')}
        value={draft.wishes}
        onChange={(wishes) => setDraft({ ...draft, wishes })}
        onSkip={() => setDraft({ ...draft, wishes: [] })}
        options={WISHES.map((v) => ({ value: v, label: t(`wish.${v}`) }))}
      />
      <ChoiceChips<'not_ready'>
        multiple
        label={t('wish.notReady')}
        value={draft.notReady ? ['not_ready'] : []}
        onChange={(v) => setDraft({ ...draft, notReady: v.length > 0 })}
        options={[{ value: 'not_ready', label: t('wish.notReady') }]}
      />
    </Step>
  );
}
