// /partner (FR-8.4): the partner's dark inbox. Code, recipient, received, expires and status for every hand-over; no
// summary body here. No PIN and no IndexedDB: everything comes from the referral API (fictional data only).
import { Inbox } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { Button, Card, EmptyState, Skeleton, StatusBadge } from '@/core/ui';
import { PartnerGate } from '../components/PartnerGate';
import { PartnerHeader } from '../components/PartnerHeader';
import { inbox, STATUS_TONE, type InboxItem } from '../lib/partner';
import { when } from '../lib/when';

/** `/partner`, behind the partner sign-in. */
export default function PartnerPage() {
  return <PartnerGate><InboxList /></PartnerGate>;
}

function InboxList() {
  const { t } = useTranslation('partner');
  const lang = useUi((s) => s.lang);
  const [items, setItems] = useState<InboxItem[] | 'failed' | null>(null);

  const load = useCallback(() => inbox().then((r) => setItems(r.ok ? r.data : 'failed')), []);
  useEffect(() => { void load(); }, [load]);
  const retry = () => { setItems(null); void load(); };

  return (
    <main className="mx-auto flex max-w-site flex-col gap-6 px-4 pb-10 pt-6">
      <PartnerHeader title={t('inbox.title')} intro={t('inbox.intro')} />
      {items === 'failed' ? (
        <Card className="flex flex-col items-start gap-3">
          <p role="alert" className="font-ui text-base text-ink">{t('inbox.failed')}</p>
          <Button variant="secondary" onClick={retry}>{t('retry')}</Button>
        </Card>
      ) : !items ? (
        <Skeleton className="h-32 w-full" />
      ) : items.length === 0 ? (
        <Card><EmptyState icon={<Inbox size={26} />} title={t('inbox.empty')} body={t('inbox.emptyBody')} /></Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2" data-testid="inbox">
          {items.map((it) => (
            <li key={it.token}>
              <Card className="flex h-full flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col">
                    <p className="font-ui text-sm text-muted">{t('inbox.code')}</p>
                    <p className="break-all font-mono text-lg font-semibold text-ink">{it.caseCode}</p>
                  </div>
                  <StatusBadge tone={STATUS_TONE[it.status]}>{t(`pstatus.${it.status}`)}</StatusBadge>
                </div>
                <p className="font-ui text-base text-ink">{t('view.for', { recipient: t(`recipient.${it.recipient}`) })}</p>
                <div className="flex flex-col font-ui text-sm text-muted">
                  <span>{t('inbox.received', { date: when(it.createdAt, lang) })}</span>
                  <span>{t('inbox.expires', { date: when(it.expiresAt, lang) })}</span>
                </div>
                {it.status !== 'expired' && (
                  <Link
                    to={`/partner/h/${encodeURIComponent(it.token)}`}
                    className="mt-auto inline-flex min-h-11 items-center justify-center rounded-input bg-primary px-4 font-ui text-base font-medium text-surface"
                  >
                    {t('inbox.open')}
                  </Link>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
