// SimulatedBadge (CLAUDE.md): every simulated thing (partner reply, monitoring alert, mock platform) carries it.
import { FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from './StatusBadge';

/** The "Simulated" badge. */
export function SimulatedBadge({ className }: { className?: string }) {
  const { t } = useTranslation('core');
  return (
    <StatusBadge tone="warn" icon={<FlaskConical aria-hidden size={14} />} className={className}>
      {t('simulated')}
    </StatusBadge>
  );
}
