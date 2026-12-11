// One sent hand-over on the survivor's screen: the one-time link, where it stands (polled at a calm interval until
// the answer cannot change), the partner's acknowledgement (first name or role only, Simulated), "Simulate no reply"
// with the next best route, and Withdraw, which says plainly what cannot be recalled.
import { CheckCircle2, Clock, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Handover } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { ConnectionRibbons } from '@/core/graphics';
import { Button, Card, Dialog, SimulatedBadge, StatusBadge, type BadgeTone } from '@/core/ui';
import { checkStatus, isFinal, POLL_MS, withdraw, type LiveStatus } from '../lib/handover';
import { when } from '../lib/when';

const TONE: Record<LiveStatus, BadgeTone> = {
  waiting: 'info', acknowledged: 'success', not_usable: 'warn', expired: 'neutral', withdrawn: 'neutral', offline: 'neutral',
};

/** Polls one hand-over while it can still change: every POLL_MS, and at once when the tab comes back into view. */
function useLiveStatus(initial: Handover, withdrawn: boolean) {
  const [h, setH] = useState(initial);
  const [status, setStatus] = useState<LiveStatus>(() =>
    withdrawn ? 'withdrawn' : initial.ack ? 'acknowledged' : Date.parse(initial.expiresAt) <= Date.now() ? 'expired' : 'waiting');
  const latest = useRef(initial); // the hand-over as last saved, read by the poller without restarting it
  const final = isFinal(status);
  useEffect(() => {
    if (final) return;
    let live = true;
    const tick = () => {
      if (document.visibilityState !== 'visible') return; // a hidden tab asks nothing
      checkStatus(latest.current)
        .then((r) => { if (live) { latest.current = r.handover; setH(r.handover); setStatus(r.status); } })
        .catch(() => {}); // locked meanwhile: the shell shows the PIN screen
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { live = false; clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [final]); // set up once, stopped once: a waiting/offline flip does not restart it
  return { h, status, setStatus };
}

/** A sent hand-over. `onSendOther` takes the person back to the form to choose another recipient. */
export function HandoverCard({ handover, withdrawn, onSendOther }: {
  handover: Handover; withdrawn: boolean; onSendOther: () => void;
}) {
  const { t } = useTranslation('partner');
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const { h, status, setStatus } = useLiveStatus(handover, withdrawn);
  const [noReply, setNoReply] = useState(false);
  const [asking, setAsking] = useState(false);
  const recipient = t(`recipient.${h.recipient}`);
  const link = `${location.origin}/partner/h/${h.token}`;
  const open = status === 'waiting' || status === 'offline';

  const copy = () => navigator.clipboard.writeText(link)
    .then(() => toast(t('link.copied'), 'success'), () => toast(t('link.copyFailed'), 'error'));

  const onWithdraw = async () => {
    setAsking(false);
    if (await withdraw(h.id).catch(() => false)) {
      setStatus('withdrawn');
      toast(t('withdraw.done'), 'success');
    } else toast(t('withdraw.failed'), 'error');
  };

  return (
    <Card tone="sanctuary" className="flex flex-col gap-4" data-testid="handover-card">
      {/* The Connection, from real states only: this card exists once the server confirmed the send, so the ribbons
          reach each other while it waits; the partner's real acknowledgement adds the diamond where they meet.
          Withdrawn, expired or not usable: they stay apart. */}
      <ConnectionRibbons
        joined={status === 'waiting' || status === 'offline' || status === 'acknowledged'}
        met={status === 'acknowledged'}
        className="-mx-2 -mt-2 h-14 w-[calc(100%+1rem)]"
      />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-display text-lg font-semibold text-ink">{t('sent.title', { recipient })}</h3>
          <p className="font-ui text-sm text-muted">{t('sent.at', { date: when(h.createdAt, lang) })}</p>
        </div>
        <StatusBadge tone={TONE[status]} icon={status === 'waiting' ? <Clock size={14} aria-hidden /> : undefined}>
          <span role="status">{t(`status.${status}`)}</span>
        </StatusBadge>
      </div>

      {h.ack && status !== 'withdrawn' && (
        <div className="flex flex-col gap-1 rounded-input border border-lilac bg-surface p-3 shadow-soft" data-testid="ack">
          <div className="flex flex-wrap items-center gap-2">
            <CheckCircle2 size={18} aria-hidden className="text-primary" />
            <p className="font-ui text-base font-semibold text-ink">{t('ack.title', { by: h.ack.by })}</p>
            <SimulatedBadge />
          </div>
          {h.ack.note && <p className="whitespace-pre-line break-words font-ui text-base text-ink">{h.ack.note}</p>}
          <p className="font-ui text-sm text-muted">{t('ack.at', { date: when(h.ack.at, lang) })}</p>
        </div>
      )}

      {status === 'not_usable' && <p className="font-ui text-base text-ink">{t('notUsableBody')}</p>}

      {open && (
        <div className="flex flex-col gap-2">
          <p className="font-ui text-sm font-medium text-ink">{t('link.title')}</p>
          <p className="break-all rounded-input border border-edge bg-surface px-3 py-2 font-mono text-sm text-ink" data-testid="handover-link">{link}</p>
          <p className="font-ui text-sm text-muted">{t('link.expires', { date: when(h.expiresAt, lang) })}</p>
          <Button variant="secondary" onClick={copy} className="self-start"><Copy size={18} aria-hidden />{t('link.copy')}</Button>
        </div>
      )}

      {((noReply && open) || status === 'not_usable') && (
        <div className="flex flex-col gap-2 rounded-input border border-line bg-surface p-3">
          {noReply && <p className="font-ui text-base font-semibold text-ink">{t('noReply.title', { recipient })}</p>}
          <p className="font-ui text-base text-ink">{t('noReply.body')}</p>
          <div className="flex flex-wrap gap-2">
            <Link to="/app/plan" className="inline-flex min-h-11 items-center rounded-input bg-primary px-4 font-ui text-base font-medium text-surface">{t('noReply.plan')}</Link>
            <Button variant="secondary" onClick={onSendOther}>{t('noReply.other')}</Button>
          </div>
        </div>
      )}

      {status !== 'withdrawn' && (
        <div className="flex flex-wrap gap-2">
          {status === 'waiting' && !noReply && (
            <Button variant="ghost" onClick={() => setNoReply(true)}>{t('noReply.button')}<SimulatedBadge /></Button>
          )}
          <Button variant="danger" onClick={() => setAsking(true)}>{t('withdraw.button')}</Button>
        </div>
      )}

      <Dialog
        open={asking}
        onOpenChange={setAsking}
        alert
        title={t('withdraw.title')}
        description={t('withdraw.body', { recipient })}
        footer={
          <>
            <Button block variant="danger" onClick={() => void onWithdraw()}>{t('withdraw.confirm')}</Button>
            <Button block variant="ghost" onClick={() => setAsking(false)}>{t('withdraw.keep')}</Button>
          </>
        }
      />
    </Card>
  );
}
