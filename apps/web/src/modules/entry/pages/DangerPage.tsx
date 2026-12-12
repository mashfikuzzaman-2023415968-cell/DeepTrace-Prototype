// `/app/danger`, the emergency window (FR-2.1, CP-14 step 5, proposal 8.7): 999 first, then 109 and PCSW, 1098 on the
// child path. Numbers from the proposal (Appendix C, section 7 [12]). Calm, never a red screen (spec 6). Nothing is stored.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Button, Card, SimulatedBadge } from '@/core/ui';
import { Step } from '../components/Step';

const CALL = 'flex min-h-14 items-center justify-center rounded-card px-4 text-center font-ui text-lg font-semibold';
const FIRST = `${CALL} bg-ink text-paper`;
const OTHER = `${CALL} border border-edge bg-surface text-ink`;

/**
 * Tap-to-call lines, a simulated caseworker call-back (rule R1), then Continue: back where the person was when the
 * window was opened from the header button or the assistant (router state `back`), else on to the age question.
 */
export default function DangerPage() {
  const { t } = useTranslation('entry');
  const navigate = useNavigate();
  const back = (useLocation().state as { back?: boolean } | null)?.back === true;
  const under18 = useUi((s) => s.under18);
  const [asked, setAsked] = useState(false); // in memory only: nothing is stored or sent
  return (
    <Step
      title={t('danger.title')}
      subtitle={t('danger.body')}
      actions={<Button variant="secondary" block onClick={() => (back ? navigate(-1) : navigate('/app/age'))}>{t('danger.continue')}</Button>}
    >
      <div className="flex flex-col gap-3" data-testid="emergency-window">
        {/* tel: links keep ASCII digits; the label is translated */}
        <a href="tel:999" className={FIRST}>{t('danger.call999')}</a>
        {under18 && <a href="tel:1098" className={OTHER}>{t('danger.call1098')}</a>}
        <a href="tel:109" className={OTHER}>{t('danger.call109')}</a>
        <a href="tel:01320000888" className={OTHER}>{t('danger.callPcsw')}</a>
      </div>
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
