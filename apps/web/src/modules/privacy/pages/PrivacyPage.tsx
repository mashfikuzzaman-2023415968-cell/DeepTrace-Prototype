// /app/privacy (FR-12.1; proposal 9.6, 8.2): layered consent in plain words (this phone, the server, never collected),
// withdraw the one server item that can be withdrawn, an honest PIN note, and Delete everything with a typed confirmation.
import { Ban, Check, KeyRound, Server, Smartphone, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Card, Field, num, Sheet, StatusBadge, TextInput } from '@/core/ui';
import { Layer, Page } from '../components/bits';
import { isConfirmWord, withdrawWatch } from '../lib/privacy';

const ON_PHONE = ['answers', 'evidence', 'plan', 'registry', 'ladder'] as const;
const NEVER = ['pictures', 'pin', 'names', 'location'] as const;

/** `/app/privacy`. */
export default function PrivacyPage() {
  const { t } = useTranslation(['privacy', 'core']);
  const lang = useUi((s) => s.lang);
  const toast = useUi((s) => s.toast);
  const navigate = useNavigate();
  const [watching, setWatching] = useState(false);
  const [handovers, setHandovers] = useState(0);
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    // Locked or no case: nothing is on the server for this phone, so both read as "none".
    void Promise.all([
      caseStore.getMonitoring().then((m) => m.enabled, () => false), // the watch list exists only while monitoring is on
      caseStore.listHandovers().catch(() => []),
    ]).then(([on, h]) => {
      if (!live) return;
      setWatching(on);
      setHandovers(h.length);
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
            <dd className="text-muted">
              {handovers ? t('server.handoversCount', { count: handovers, n: num(handovers, lang) }) : t('server.handoversNone')}{' '}
              {t('server.handoversNote')}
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
