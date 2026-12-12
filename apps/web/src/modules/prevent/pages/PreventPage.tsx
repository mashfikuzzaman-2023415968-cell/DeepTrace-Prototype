// `/app/prevent` (CP-14, spec 8.6 step 8; proposal 6.0 D, M17, FR-17.1, U23): stop a picture being uploaded, without
// it leaving the phone. StopNCII for adults; Take It Down for pictures taken under 18, and only then (T-PREVENT).
// What each service does and does not do, in plain words [19]. External links only: DeepTrace sends nothing.
import { Check, ExternalLink, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Button, Card, ChoiceChips, PageHeader } from '@/core/ui';

type Taken = 'adult' | 'under18';
const SERVICES = {
  stopncii: { url: 'https://stopncii.org', does: 3, doesNot: 3 },
  takeitdown: { url: 'https://takeitdown.ncmec.org', does: 2, doesNot: 2 },
} as const;

/** The prevention screen. The "when was it taken" answer lives in this screen's memory only. */
export default function PreventPage() {
  const { t } = useTranslation(['prevent', 'core']);
  const navigate = useNavigate();
  const under18 = useUi((s) => s.under18);
  const [taken, setTaken] = useState<Taken | null>(null);
  const child = under18 || taken === 'under18';
  const id = child ? 'takeitdown' : 'stopncii';
  const s = SERVICES[id];

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-16 pt-2">
      <PageHeader title={t('title')} subtitle={t('subtitle')} onBack={() => navigate('/app/home')} />

      {!under18 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-ui text-base font-medium text-ink">{t('taken.q')}</h2>
          <ChoiceChips<Taken> label={t('taken.q')} value={taken} onChange={setTaken} onSkip={() => setTaken(null)}
            options={[{ value: 'adult', label: t('taken.adult') }, { value: 'under18', label: t('taken.under18') }]} />
          <p className="text-sm text-muted">{t('taken.hint')}</p>
        </section>
      )}

      <Card className="flex flex-col gap-4 p-5" data-testid={`prevent-${id}`}>
        <h2 className="font-display text-xl text-ink">{t(`${id}.name`)}</h2>
        <p className="text-ink">{t(`${id}.for`)}</p>
        <div className="flex flex-col gap-2">
          <h3 className="font-ui font-semibold text-ink">{t('does')}</h3>
          <ul className="flex flex-col gap-2">
            {Array.from({ length: s.does }, (_, i) => (
              <li key={i} className="flex gap-2 text-ink"><Check aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{t(`${id}.does.${i}`)}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="font-ui font-semibold text-ink">{t('doesNot')}</h3>
          <ul className="flex flex-col gap-2">
            {Array.from({ length: s.doesNot }, (_, i) => (
              <li key={i} className="flex gap-2 text-ink"><X aria-hidden size={18} className="mt-1 shrink-0 text-muted" />{t(`${id}.doesNot.${i}`)}</li>
            ))}
          </ul>
        </div>
        <a href={s.url} target="_blank" rel="noopener noreferrer" data-testid="prevent-link"
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-input bg-primary px-5 py-2 font-ui font-semibold text-surface">
          {t(`${id}.open`)}<ExternalLink aria-hidden size={18} />
        </a>
        <p className="text-sm text-muted">{t('leave')}</p>
        {child && (
          <a href="tel:1098" className="inline-flex min-h-11 items-center gap-2 self-start rounded-input border border-edge bg-surface px-4 font-ui font-semibold text-primary">
            <Phone aria-hidden size={18} />{t('call1098')}
          </a>
        )}
      </Card>

      <Card className="flex flex-col gap-2 p-5">
        <h2 className="font-display text-lg text-ink">{t('platform.title')}</h2>
        <p className="text-ink">{t('platform.body')}</p>
        <p className="text-sm text-muted">{t('source')}</p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => navigate('/app/seal')}>{t('seal')}</Button>
        <Button variant="secondary" onClick={() => navigate('/app/reports')}>{t('reports')}</Button>
      </div>
    </main>
  );
}
