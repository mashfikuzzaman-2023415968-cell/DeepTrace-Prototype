// /app/evidence/:id: one sealed item. The fingerprints with Copy buttons, the details, the custody timeline with
// "Chain intact", the time receipt, and the way to the signal check (Phase 2) (spec 8.1, FR-3.1, FR-3.3, FR-3.6).
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import type { CustodyEntry, EvidenceItem } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore, LockedError } from '@/core/store';
import { verifyChain } from '@/core/store/custody';
import { BottomActionBar, Button, cx, date, Card, PageHeader } from '@/core/ui';
import { CustodyLog } from '../components/CustodyLog';
import { Fingerprint } from '../components/Fingerprint';
import { Picture } from '../components/Picture';
import { when } from '../lib/when';

/** Everything the screen shows, read once from the store. */
interface Loaded {
  item: EvidenceItem;
  url: string | null; // a local object URL of the picture, when one was kept
  custody: CustodyEntry[];
  chainOk: boolean;
}

/** One label and its value, as the context and the receipt cards list them. */
interface Row { label: string; value: ReactNode; mono?: boolean }

/** A definition list of rows. */
function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className="flex flex-col gap-3">
      {rows.map(({ label, value, mono }) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="font-ui text-sm font-medium text-muted">{label}</dt>
          <dd className={cx('text-ink', mono ? 'break-all font-mono text-sm' : 'break-words font-ui text-base')}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** `/app/evidence/:id`: the detail of one item. */
export default function EvidenceIdPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation(['seal', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [data, setData] = useState<Loaded | null | 'missing'>(null);

  useEffect(() => {
    let live = true;
    let url: string | null = null;
    (async () => {
      const item = (await caseStore.listEvidence()).find((e) => e.id === id);
      if (!item) {
        if (live) setData('missing');
        return;
      }
      const blob = item.blobId ? await caseStore.getBlob(item.id) : null;
      url = blob ? URL.createObjectURL(blob) : null;
      // Read the log once and check that same copy (verifyCustody would read and decrypt it all again).
      const custody = await caseStore.listCustody();
      const chain = await verifyChain(custody);
      if (!live) return;
      setData({ item, url, custody: custody.filter((e) => e.evidenceId === id), chainOk: chain.ok });
    })().catch((e: unknown) => {
      // Locked: the shell takes the person to the PIN screen. Anything else (no active case, a broken row) must not
      // leave an empty page: say the evidence is not here and offer the way back (fail closed, #19).
      if (live && !(e instanceof LockedError)) setData('missing');
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  if (data === 'missing') {
    return (
      <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
        <PageHeader title={t('list.title')} onBack={() => navigate('/app/evidence')} />
        <Card role="alert">
          <p className="font-ui text-base text-ink">{t('detail.missing')}</p>
        </Card>
        <BottomActionBar>
          <Button block onClick={() => navigate('/app/evidence')}>{t('core:back')}</Button>
        </BottomActionBar>
      </main>
    );
  }
  if (!data) return null; // still reading from the store

  const { item, url, custody, chainOk } = data;
  const c = item.context;
  const rows: Row[] = [];
  if (c.url) rows.push({ label: t('ctx.link'), value: c.url }); // shown as text: the app never opens it by itself
  if (c.platform) rows.push({ label: t('ctx.platform'), value: t(`platform.${c.platform}`) });
  if (c.account) rows.push({ label: t('ctx.account'), value: c.account });
  if (c.firstSeenAt) rows.push({ label: t('ctx.firstSeen'), value: date(c.firstSeenAt, lang) });
  if (c.caption) rows.push({ label: t('ctx.caption'), value: c.caption });

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader
        title={t('list.title')}
        subtitle={c.platform ? `${t(`kind.${item.kind}`)} · ${t(`platform.${c.platform}`)}` : t(`kind.${item.kind}`)}
        onBack={() => navigate('/app/evidence')}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <Picture src={url} safe={item.nsfw === 'safe'} />
        </Card>
        <div className="flex flex-col gap-6">
          {(item.sha256 || item.phash) && (
            <Card tone="clarity" className="flex flex-col gap-4">
              <h2 className="font-display text-xl text-ink">{t('detail.fingerprints')}</h2>
              {item.sha256 && <Fingerprint label="SHA-256" value={item.sha256} copyLabel={t('detail.copySha')} />}
              {item.phash && <Fingerprint label="pHash" value={item.phash} copyLabel={t('detail.copyPhash')} />}
            </Card>
          )}
          <Card className="flex flex-col gap-3">
            <h2 className="font-display text-xl text-ink">{t('detail.context')}</h2>
            {rows.length === 0 ? (
              <p className="font-ui text-base text-muted">{t('detail.nothing')}</p>
            ) : (
              <Rows rows={rows} />
            )}
          </Card>
        </div>
      </div>
      <Card>
        <h2 className="mb-4 font-display text-xl text-ink">{t('detail.history')}</h2>
        <CustodyLog entries={custody} ok={chainOk} />
      </Card>
      {item.receipt && (
        <Card className="flex flex-col gap-3">
          <h2 className="font-display text-xl text-ink">{t('detail.receipt')}</h2>
          <Rows
            rows={[
              { label: t('detail.serverTime'), value: when(item.receipt.serverTime, lang) },
              { label: t('detail.signature'), value: item.receipt.sig, mono: true },
            ]}
          />
        </Card>
      )}
      <BottomActionBar>
        <Button block onClick={() => navigate(`/app/signals/${item.id}`)}>{t('detail.signals')}</Button>
      </BottomActionBar>
    </main>
  );
}
