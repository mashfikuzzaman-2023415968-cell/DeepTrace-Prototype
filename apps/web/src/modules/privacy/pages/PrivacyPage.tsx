// /app/privacy (FR-12.1; proposal 9.6, 8.2): layered consent in plain words (this phone, the server, never collected),
// withdraw what the server holds (the monitoring watch list, each hand-over), an honest PIN note, and Delete everything
// with a typed confirmation.
import { Ban, Check, Clock, KeyRound, Server, Smartphone, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import type { Handover } from '@/core/contracts';
import { Button, Card, ChoiceChips, date, Field, Sheet, StatusBadge, TextInput } from '@/core/ui';
import { Layer, Page } from '../components/bits';
import { DELETE_AFTER, type DeleteAfter, readPolicy, setPolicy } from '../lib/deletion';
import { isConfirmWord, withdrawHandover, withdrawnHandovers, withdrawWatch } from '../lib/privacy';

const ON_PHONE = ['answers', 'evidence', 'plan', 'registry', 'ladder'] as const;
const NEVER = ['pictures', 'pin', 'names', 'location'] as const;

/** `/app/privacy`. */
export default function PrivacyPage() {
  const { t } = useTranslation(['privacy', 'core', 'partner']);
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const navigate = useNavigate();
  const [watching, setWatching] = useState(false);
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [withdrawn, setWithdrawn] = useState<Record<string, string>>({});
  const [pulling, setPulling] = useState<Handover | null>(null);
  const [pullBusy, setPullBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [policy, setPolicyState] = useState<DeleteAfter>(readPolicy);
  const choosePolicy = (p: DeleteAfter) => {
    setPolicy(p);
    setPolicyState(p);
    toast(t('policy.saved'), 'success');
  };

  useEffect(() => {
    let live = true;
    // Locked or no case: nothing is on the server for this phone, so both read as "none".
    void Promise.all([
      caseStore.getMonitoring().then((m) => m.enabled, () => false), // the watch list exists only while monitoring is on
      caseStore.listHandovers().catch(() => []),
      withdrawnHandovers().catch(() => ({})),
    ]).then(([on, h, w]) => {
      if (!live) return;
      setWatching(on);
      setHandovers(h);
      setWithdrawn(w);
    });
    return () => {
      live = false;
    };
  }, []);

  const withdraw = async () => {
    setAsking(false);
    const told = await withdrawWatch().catch(() => false);
    setWatching(false);
    toast(told ? t('server.withdrawDone') : t('server.withdrawOffline'), told ? 'success' : 'info');
  };
  const pull = async (h: Handover) => {
    setPulling(null);
    setPullBusy(true); // one withdraw at a time: each rewrites ext.partner
    const at = await withdrawHandover(h.id);
    setPullBusy(false);
    if (at) {
      setWithdrawn((w) => ({ ...w, [h.id]: at }));
      toast(t('server.handoverDone'), 'success');
    } else {
      toast(t('server.handoverFailed'), 'error');
    }
  };
  const wipe = async () => {
    setBusy(true);
    try {
      await caseStore.wipeAll(); // every table of this phone's vault, the tab's storage, and the lock
      navigate('/app', { replace: true }); // like QuickExit: no way Back into the deleted case
    } catch {
      setBusy(false);
      toast(t('delete.failed'), 'error');
    }
  };

  return (
    <Page title={t('title')} subtitle={t('subtitle')}>
      <Layer icon={<Smartphone size={18} />} title={t('phone.title')} testId="layer-phone">
        <ul className="flex flex-col gap-2 font-ui text-base text-ink">
          {ON_PHONE.map((k) => (
            <li key={k} className="flex items-start gap-2">
              <Check aria-hidden size={18} className="mt-1 shrink-0 text-primary" />
              {t(`phone.${k}`)}
            </li>
          ))}
        </ul>
      </Layer>

      <Layer icon={<Server size={18} />} title={t('server.title')} testId="layer-server">
        <dl className="flex flex-col gap-4 font-ui text-base">
          <div className="flex flex-col gap-1">
            <dt className="font-semibold text-ink">{t('server.receipts')}</dt>
            <dd className="text-muted">{t('server.receiptsBody')}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-semibold text-ink">{t('server.handovers')}</dt>
            <dd className="flex flex-col gap-2 text-muted">
              <span>{handovers.length ? t('server.handoversNote') : t('server.handoversNone')}</span>
              {handovers.length > 0 && (
                <ul className="flex flex-col gap-2" data-testid="handover-list">
                  {handovers.map((h) => (
                    <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-input border border-line px-3 py-2">
                      <span className="text-ink">
                        {t(`partner:recipient.${h.recipient}`)} · {date(h.createdAt, lang)}
                      </span>
                      {withdrawn[h.id] ? (
                        <StatusBadge tone="neutral">{t('server.handoverWithdrawn')}</StatusBadge>
                      ) : (
                        <Button variant="secondary" disabled={pullBusy} onClick={() => setPulling(h)}>{t('server.handoverWithdraw')}</Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
          <div className="flex flex-col items-start gap-2">
            <dt className="font-semibold text-ink">{t('server.watch')}</dt>
            <dd className="text-muted">{watching ? t('server.watchOn') : t('server.watchOff')}</dd>
            {watching && (
              <Button variant="secondary" onClick={() => setAsking(true)}>{t('server.withdraw')}</Button>
            )}
          </div>
        </dl>
      </Layer>

      <Layer icon={<Ban size={18} />} title={t('never.title')} testId="layer-never">
        <ul className="flex flex-wrap gap-2">
          {NEVER.map((k) => (
            <li key={k}>
              <StatusBadge tone="neutral">{t(`never.${k}`)}</StatusBadge>
            </li>
          ))}
        </ul>
      </Layer>

      <Layer icon={<Clock size={18} />} title={t('policy.title')} testId="deletion-policy">
        <p className="font-ui text-base text-ink">{t('policy.body')}</p>
        <ChoiceChips<string> label={t('policy.title')} value={String(policy)} onChange={(v) => choosePolicy(v === 'never' ? 'never' : (Number(v) as 30 | 90))}
          options={DELETE_AFTER.map((p) => ({ value: String(p), label: t(`policy.${p}`) }))} />
        <p className="font-ui text-sm text-muted">{t('policy.how')}</p>
      </Layer>

      <section className="flex items-start gap-3 rounded-input bg-[var(--warn-bg)] px-4 py-3 font-ui text-base text-accent-ink">
        <KeyRound aria-hidden size={22} className="mt-0.5 shrink-0" />
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold">{t('pin.title')}</h2>
          <p>{t('pin.body')}</p>
        </div>
      </section>

      <Card className="flex flex-col gap-3 border border-danger p-4 md:p-5">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
          <Trash2 aria-hidden size={20} className="text-danger" />
          {t('delete.title')}
        </h2>
        <p className="font-ui text-base text-ink">{t('delete.body')}</p>
        <Field label={t('delete.type')}>
          {(control) => (
            <TextInput
              {...control}
              value={word}
              onChange={(e) => setWord(e.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              data-testid="delete-word"
            />
          )}
        </Field>
        <Button variant="danger" block className="sm:w-auto sm:self-start" disabled={!isConfirmWord(word) || busy} onClick={() => void wipe()}>
          {t('delete.button')}
        </Button>
      </Card>

      <Sheet
        open={pulling !== null}
        onOpenChange={(o) => !o && setPulling(null)}
        title={t('server.handoverTitle')}
        description={t('server.handoverBody')}
        footer={
          <>
            <Button block onClick={() => pulling && void pull(pulling)}>{t('server.handoverWithdraw')}</Button>
            <Button block variant="ghost" onClick={() => setPulling(null)}>{t('core:notNow')}</Button>
          </>
        }
      />

      <Sheet
        open={asking}
        onOpenChange={setAsking}
        title={t('server.withdrawTitle')}
        description={t('server.withdrawBody')}
        footer={
          <>
            <Button block onClick={() => void withdraw()}>{t('server.withdraw')}</Button>
            <Button block variant="ghost" onClick={() => setAsking(false)}>{t('core:notNow')}</Button>
          </>
        }
      />
    </Page>
  );
}
