// S3 `/app/situation`: tap-only situation, optional setting, gender, original photo and free text (FR-2.3).
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Situation, TriageAnswers } from '@/core/contracts';
import { Button, ChoiceChips, Field } from '@/core/ui';
import { Step } from '../components/Step';
import { EMPTY_DRAFT } from '../lib/triage';
import { useIntake } from '../lib/useIntake';

const SITUATIONS: Situation[] = ['image_online', 'fake_image', 'threat_to_share', 'money_demand', 'helping_someone'];
const SETTINGS: TriageAnswers['setting'][] = ['none', 'university', 'factory'];
const GENDERS: TriageAnswers['survivorGender'][] = ['woman', 'man', 'other', 'prefer_not'];
const ORIGINAL: TriageAnswers['hasOriginal'][] = ['yes', 'no', 'unknown'];

/** Every question can be skipped (Skip resets it to its default). Next saves and goes to the wish screen. */
export default function SituationPage() {
  const { t } = useTranslation(['entry', 'core']);
  const navigate = useNavigate();
  const { draft, ready, setDraft, save } = useIntake();
  const set = (patch: Partial<typeof draft>) => setDraft({ ...draft, ...patch });
  const next = async () => {
    await save(draft);
    navigate('/app/wish');
  };
  return (
    <Step
      title={t('situation.title')}
      subtitle={t('situation.sub')}
      actions={<Button block disabled={!ready} onClick={next}>{t('core:next')}</Button>}
    >
      <ChoiceChips<Situation>
        multiple
        label={t('situation.q')}
        value={draft.situations}
        onChange={(situations) => set({ situations })}
        onSkip={() => set({ situations: [] })}
        options={SITUATIONS.map((v) => ({ value: v, label: t(`situation.${v}`) }))}
      />
      <Question title={t('situation.settingQ')}>
        <ChoiceChips
          label={t('situation.settingQ')}
          value={draft.setting}
          onChange={(setting) => set({ setting })}
          onSkip={() => set({ setting: EMPTY_DRAFT.setting })}
          options={SETTINGS.map((v) => ({ value: v, label: t(`situation.setting_${v}`) }))}
        />
      </Question>
      <Question title={t('situation.genderQ')}>
        <ChoiceChips
          label={t('situation.genderQ')}
          value={draft.gender}
          onChange={(gender) => set({ gender })}
          onSkip={() => set({ gender: EMPTY_DRAFT.gender })}
          options={GENDERS.map((v) => ({ value: v, label: t(`situation.gender_${v}`) }))}
        />
      </Question>
      <Question title={t('situation.originalQ')}>
        <ChoiceChips
          label={t('situation.originalQ')}
          value={draft.hasOriginal}
          onChange={(hasOriginal) => set({ hasOriginal })}
          onSkip={() => set({ hasOriginal: EMPTY_DRAFT.hasOriginal })}
          options={ORIGINAL.map((v) => ({ value: v, label: t(`situation.original_${v}`) }))}
        />
      </Question>
      <Field label={t('situation.textLabel')} hint={t('situation.textHint')}>
        {(c) => (
          <textarea
            {...c}
            rows={3}
            maxLength={500}
            value={draft.freeText}
            onChange={(e) => set({ freeText: e.target.value })}
            className="w-full rounded-input border border-edge bg-surface p-3 font-ui text-base text-ink"
          />
        )}
      </Field>
    </Step>
  );
}

/** A sub-question with its visible heading. */
function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-lg text-ink">{title}</h2>
      {children}
    </section>
  );
}
