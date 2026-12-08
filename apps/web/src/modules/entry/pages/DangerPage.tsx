// `/app/danger`: emergency numbers first (FR-2.1). Calm, never a red screen (spec 6).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button, Card, SimulatedBadge } from '@/core/ui';
import { Step } from '../components/Step';

const CALL = 'flex min-h-14 items-center justify-center rounded-card bg-ink px-4 font-ui text-lg font-semibold text-paper';

/** Tap-to-call 999 and 109 (numbers from the proposal, Appendix C), a simulated caseworker call-back (rule R1), then continue. */
export default function DangerPage() {
  const { t } = useTranslation('entry');
  const navigate = useNavigate();
  const [asked, setAsked] = useState(false); // nothing is stored or sent: there is no case yet at this point
  return (
    <Step
      title={t('danger.title')}
      subtitle={t('danger.body')}
      actions={<Button variant="secondary" block onClick={() => navigate('/app/age')}>{t('danger.continue')}</Button>}
    >
      {/* tel: links keep ASCII digits; the label is translated */}
      <a href="tel:999" className={CALL}>{t('danger.call999')}</a>
      <a href="tel:109" className={CALL}>{t('danger.call109')}</a>
      <p className="text-sm text-muted">{t('danger.callNote')}</p>
      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-lg text-ink">{t('danger.callbackTitle')}</h2>
        <p className="text-muted">{t('danger.callbackBody')}</p>
        {asked ? (
          <div role="status" className="flex flex-col items-start gap-2">
            <SimulatedBadge />
            <p className="text-ink">{t('danger.callbackDone')}</p>
          </div>
        ) : (
          <Button variant="secondary" className="self-start" onClick={() => setAsked(true)}>{t('danger.callbackAsk')}</Button>
        )}
      </Card>
    </Step>
  );
}
