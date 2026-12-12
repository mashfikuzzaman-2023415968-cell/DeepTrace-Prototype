// CustodyLog: the hash-chained record of one piece of evidence on the shared Timeline (FR-3.6), with "Chain intact" when
// `caseStore.verifyCustody()` still holds. The action is translated; the entry's own detail is data for the pack.
import { Check, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CustodyEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { StatusBadge, Timeline } from '@/core/ui';
import { when } from '../lib/when';

interface CustodyLogProps {
  /** The entries of this evidence, in order. */
  entries: CustodyEntry[];
  /** Whether the chain still verifies. */
  ok: boolean;
}

/** The chain badge and the timeline under it. */
export function CustodyLog({ entries, ok }: CustodyLogProps) {
  const { t } = useTranslation('seal');
  const lang = useUi((s) => s.lang);

  return (
    <div className="flex flex-col gap-4">
      <StatusBadge
        tone={ok ? 'success' : 'danger'}
        className="self-start"
        icon={ok ? <ShieldCheck aria-hidden size={12} /> : <ShieldAlert aria-hidden size={12} />}
      >
        {ok ? t('detail.chainOk') : t('detail.chainBroken')}
      </StatusBadge>
      <Timeline
        label={t('detail.history')}
        items={entries.map((e) => ({
          id: e.id,
          title: t(`action.${e.action}`),
          time: when(e.at, lang),
          state: 'done' as const,
          icon: <Check aria-hidden size={16} />,
        }))}
      />
    </div>
  );
}
