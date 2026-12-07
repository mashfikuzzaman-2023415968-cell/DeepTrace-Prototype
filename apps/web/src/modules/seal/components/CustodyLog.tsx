// CustodyLog: the hash-chained record of one piece of evidence as a timeline (FR-3.6), with "Chain intact" when
// `caseStore.verifyCustody()` still holds. The action is translated; the entry's own detail is data for the pack.
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CustodyEntry } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { date, StatusBadge } from '@/core/ui';

interface CustodyLogProps {
  /** The entries of this evidence, in order. */
  entries: CustodyEntry[];
  /** Whether the chain still verifies. */
  ok: boolean;
}

const WHEN = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false } as const;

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
      <ol aria-label={t('detail.history')} className="flex flex-col">
        {entries.map((e, i) => (
          <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < entries.length - 1 && ( // the line that joins the dots
              <span aria-hidden="true" className="absolute left-[5px] top-4 h-full w-0.5 bg-line" />
            )}
            <span aria-hidden="true" className="mt-2 h-3 w-3 shrink-0 rounded-full bg-primary" />
            <div className="flex flex-col">
              <span className="font-ui text-base font-medium text-ink">{t(`action.${e.action}`)}</span>
              <span className="font-ui text-sm text-muted">{date(e.at, lang, WHEN)}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
