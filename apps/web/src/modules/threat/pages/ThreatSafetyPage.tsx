// /app/threat/safety, B2 (FR-13.2, proposal 6.5): danger first (999, 109), then whether the person lives with the
// survivor or uses her phone. "Yes" folds the alerting steps away at the end of the plan and makes the exit large.
import { Phone, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips } from '@/core/ui';
import { LeaveNow, LinkButton, Page } from '../components/bits';
import { telLabel } from '../lib/format';
import type { LegalApi } from '../lib/plan';
import { useThreat } from '../lib/useThreat';

/** `/app/threat/safety`. */
export default function ThreatSafetyPage() {
  const { t } = useTranslation(['threat', 'core']);
  const lang = useUi((s) => s.lang);
  const navigate = useNavigate();
  const { data, save } = useThreat();
  if (!data) return null;

  const legal = getModuleApi<LegalApi>('legal');
  // Numbers come from the legal directory only; a number missing there is simply not shown.
  const lines = [
    { id: 'emergency', label: t('safety.danger') },
    { id: 'women-children', label: t('safety.women') },
  ].flatMap((l) => {
    const n = legal?.service(l.id)?.number;
    return n ? [{ ...l, n }] : [];
  });
  const closeBy = data.ext.closeBy ?? null;

  return (
    <Page
      title={t('safety.title')}
      actions={
        <>
          <Button block onClick={() => navigate('/app/threat/accounts')}>{t('core:next')}</Button>
          <Button block variant="ghost" onClick={() => navigate('/app/threat/prevent')}>{t('core:notNow')}</Button>
        </>
      }
    >
      <Card className="flex flex-col gap-3 p-4 md:p-5">
        {lines.map((l) => (
          <div key={l.id} className="flex flex-col gap-2">
            <p className="font-ui text-base text-ink">{l.label}</p>
            <LinkButton to={`tel:${l.n}`} variant={l.id === 'emergency' ? 'primary' : 'secondary'} block className="sm:w-auto sm:self-start">
              <Phone aria-hidden size={18} />
              {t('call', { n: telLabel(l.n, lang) })}
            </LinkButton>
          </div>
        ))}
      </Card>

      {/* The chips' own label is for screen readers only; the question must be seen. */}
      <h2 className="font-display text-xl font-semibold leading-snug text-ink">{t('safety.closeQ')}</h2>
      <ChoiceChips<'yes' | 'no'>
        label={t('safety.closeQ')}
        value={closeBy}
        onChange={(v) => void save({ closeBy: v })}
        onSkip={() => void save({ closeBy: undefined })}
        options={[
          { value: 'yes', label: t('safety.yes') },
          { value: 'no', label: t('safety.no') },
        ]}
      />

      {closeBy === 'yes' && (
        <div className="flex flex-col gap-3">
          <p role="note" className="flex items-start gap-3 rounded-input bg-primary-soft px-4 py-3 font-ui text-base text-primary">
            <ShieldCheck aria-hidden size={22} className="mt-0.5 shrink-0" />
            {t('safety.closeYes')}
          </p>
          <LeaveNow />
        </div>
      )}
      {closeBy === 'no' && <p className="font-ui text-base text-muted">{t('safety.closeNo')}</p>}
    </Page>
  );
}
