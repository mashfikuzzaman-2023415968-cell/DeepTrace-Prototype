// S2 `/app/age`: the under-18 check (FR-2.2). The answer lives in memory only and is never stored.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { session } from '@/core/store';
import { useUi } from '@/core/state/ui';
import { Button, ChoiceChips } from '@/core/ui';
import { Step } from '../components/Step';

type Age = 'yes' | 'no' | 'unsure';

/** Yes or Not sure goes to the child path; No or Skip continues to the PIN (or the situation if a PIN exists). */
export default function AgePage() {
  const { t } = useTranslation(['entry', 'core']);
  const navigate = useNavigate();
  const { under18, setUnder18 } = useUi();
  const [age, setAge] = useState<Age | null>(under18 ? 'yes' : null); // S3 scenario preselects Yes in memory
  const next = async (a: Age | null) => {
    const child = a === 'yes' || a === 'unsure'; // unsure is treated as a child: the safer side
    setUnder18(child);
    if (child) return navigate('/app/child');
    navigate((await session.hasPin()) ? '/app/situation' : '/app/pin');
  };
  return (
    <Step
      title={t('age.title')}
      subtitle={t('age.why')}
      actions={<Button block disabled={!age} onClick={() => next(age)}>{t('core:next')}</Button>}
    >
      <h2 className="font-display text-xl text-ink">{t('age.q')}</h2>
      <ChoiceChips<Age>
        label={t('age.q')}
        value={age}
        onChange={setAge}
        onSkip={() => next(null)}
        options={[{ value: 'yes', label: t('yes') }, { value: 'no', label: t('no') }, { value: 'unsure', label: t('age.unsure') }]}
      />
    </Step>
  );
}
