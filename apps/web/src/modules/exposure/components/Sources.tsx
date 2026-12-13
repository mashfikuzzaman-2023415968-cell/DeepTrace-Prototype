// Sources and coverage: exactly which sources DeepTrace may check for this case, under which permission, what each
// cannot see, and why the others are off. Simulated sources say so; nothing here claims internet-wide coverage.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';
import { Card, date, SimulatedBadge, Skeleton, StatusBadge, type BadgeTone } from '@/core/ui';
import type { Client, Coverage } from '../lib/api';

const TONE: Record<string, BadgeTone> = {
  live_approved: 'success', live_user_links: 'success', live_provider_consent: 'info', demo_simulated: 'warn',
};

/** The sources tab. */
export function Sources({ c }: { c: Client }) {
  const { t } = useTranslation('exposure');
  const lang = useUi((s) => s.lang);
  const [list, setList] = useState<Coverage[] | null>(null);
  useEffect(() => { c.coverage().then((r) => r.ok && setList(r.data)); }, [c]);
  if (!list) return <Skeleton className="h-64 w-full" />;
  return (
    <div className="flex flex-col gap-4">
      <p role="note" className="rounded-card border border-line bg-surface p-4 text-ink">{t('sources.note')}</p>
      <ul className="flex flex-col gap-3" data-testid="sources">
        {list.map((s) => (
          <li key={s.id}>
            <Card className="flex flex-col gap-2 p-4">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{s.name}</span>
                <StatusBadge tone={TONE[s.label] ?? 'neutral'}>{t(`label.${s.label}`, { defaultValue: s.label })}</StatusBadge>
                {s.simulated && <SimulatedBadge />}
              </span>
              <span className="text-sm text-ink">{s.scope_description}</span>
              <span className="text-sm text-muted">{t('sources.limit', { text: s.limitation })}</span>
              {!s.scannable && s.denial_reason && <span className="text-sm text-accent-ink">{t(`deny.${s.denial_reason}`, { defaultValue: s.denial_reason })}</span>}
              {s.methods.length > 0 && <span className="text-sm text-muted">{t('sources.methods', { list: s.methods.map((m) => t(`method.${m}`)).join(', ') })}</span>}
              {s.last_successful_scan && <span className="text-sm text-muted">{t('sources.lastScan', { when: date(s.last_successful_scan, lang) })}</span>}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
