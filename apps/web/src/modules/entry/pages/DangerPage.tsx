// `/app/danger`: emergency numbers first (FR-2.1). Calm, never a red screen (spec 6).
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/core/ui';
import { Step } from '../components/Step';

const CALL = 'flex min-h-14 items-center justify-center rounded-card bg-ink px-4 font-ui text-lg font-semibold text-paper';

/** Tap-to-call 999 and 109 (numbers from the proposal, Appendix C), then continue when safe. */
export default function DangerPage() {
  const { t } = useTranslation('entry');
  const navigate = useNavigate();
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
    </Step>
  );
}
