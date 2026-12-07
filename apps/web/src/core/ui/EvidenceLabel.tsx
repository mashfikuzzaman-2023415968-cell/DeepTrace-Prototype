// EvidenceLabel (spec 6.1, FR-14.2): the four registry labels, told apart by fill and icon as well as colour.
import { BadgeCheck, Eye, Send, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { RegistryLabel } from '../contracts';
import { cx } from './cx';

const LOOK: Record<RegistryLabel, { icon: typeof Eye; cls: string }> = {
  observed: { icon: Eye, cls: 'border border-ink bg-surface text-ink' },
  survivor_reported: { icon: User, cls: 'border border-ink bg-surface text-ink' },
  reported: { icon: Send, cls: 'bg-ink text-paper' },
  officially_verified: { icon: BadgeCheck, cls: 'bg-primary text-surface' },
};

/** One registry status chip: Observed, Survivor-reported, Reported or Officially verified. */
export function EvidenceLabel({ label, className }: { label: RegistryLabel; className?: string }) {
  const { t } = useTranslation('core');
  const { icon: Icon, cls } = LOOK[label];
  return (
    <span data-label={label} className={cx('inline-flex items-center gap-1 rounded-input px-2.5 py-1 font-ui text-xs font-semibold', cls, className)}>
      <Icon aria-hidden size={14} />
      {t(`label.${label}`)}
    </span>
  );
}
