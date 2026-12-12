// /app/seal (S5, spec 8.1): pick a picture or screenshot, or add a link only; the on-device check; the optional
// details; Seal; then the seal moment and the offer of a time receipt. `?source=threat` changes the heading and the
// stored source (spec 4.4). Nothing leaves the phone except the fingerprint, and only when the survivor taps for it.
import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { EvidenceItem } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { LockedError } from '@/core/store';
import { BottomActionBar, Button, Card, PageHeader } from '@/core/ui';
import { ContextFields } from '../components/ContextFields';
import { Loading } from '../components/Loading';
import { Picture } from '../components/Picture';
import { SealFormation } from '../components/SealFormation';
import { SealMoment } from '../components/SealMoment';
import { loadModel } from '../lib/model';
import {
  isLink, prepare, requestReceipt, sealLink, sealPicture, toContext, UnreadableFileError,
  type ContextInput, type Prepared,
} from '../lib/seal';
import { when } from '../lib/when';

/** Where the screen is. A picture is only ever held in memory (an object URL) until it is sealed. */
type Stage =
  | { name: 'pick' }
  | { name: 'link' }
  | { name: 'checking' }
  | { name: 'ready'; prepared: Prepared; url: string }
  | { name: 'unreadable' }
  | { name: 'failed' }
  | { name: 'sealed'; item: EvidenceItem };

const EMPTY: ContextInput = { url: '', platform: null, account: '', firstSeen: '', caption: '' };

/** `/app/seal`: sealing, step by step. One primary action at a time, in the bottom bar or as the two big choices. */
export default function SealPage() {
  const { t } = useTranslation(['seal', 'core']);
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const lang = useUi((s) => s.lang);
  const [params] = useSearchParams();
  const source: EvidenceItem['source'] = params.get('source') === 'threat' ? 'threat' : 'survivor';
  const fileInput = useRef<HTMLInputElement>(null);
  const objectUrl = useRef<string | null>(null);
  const latest = useRef(0); // the pick being worked on; an older pick that finishes late is ignored
  const [stage, setStage] = useState<Stage>({ name: 'pick' });
  const [context, setContext] = useState<ContextInput>(EMPTY);
  const [receipt, setReceipt] = useState<'idle' | 'sending' | 'failed'>('idle'); // once received, it is on the item
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadModel().catch(() => {}); // start loading now, so the first seal does not have to wait for it
  }, []);

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); // the preview is forgotten with the screen
    },
    [],
  );

  const dropPreview = () => {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }
  };

  const pick = async (file: File) => {
    const seq = ++latest.current;
    dropPreview();
    const url = URL.createObjectURL(file); // local only: the preview never travels
    objectUrl.current = url;
    setStage({ name: 'checking' });
    try {
      const prepared = await prepare(file, loadModel);
      if (seq === latest.current) setStage({ name: 'ready', prepared, url });
    } catch (e) {
      if (seq !== latest.current) return;
      dropPreview();
      setStage(e instanceof UnreadableFileError ? { name: 'unreadable' } : { name: 'failed' });
    }
  };

  const seal = async () => {
    setBusy(true);
    try {
      if (stage.name === 'ready') {
        const item = await sealPicture(stage.prepared, toContext(context), source);
        dropPreview();
        setStage({ name: 'sealed', item });
      } else if (stage.name === 'link') {
        setStage({ name: 'sealed', item: await sealLink(toContext(context), source) });
      }
    } catch (e) {
      if (e instanceof LockedError) return; // the session locked: the shell is taking the person to the PIN screen
      dropPreview();
      setStage({ name: 'failed' }); // sealed nothing; the fingerprints were not stored
    } finally {
      setBusy(false);
    }
  };

  const getReceipt = async () => {
    if (stage.name !== 'sealed') return;
    const { item } = stage;
    setReceipt('sending');
    try {
      setStage({ name: 'sealed', item: { ...item, receipt: await requestReceipt(item) } }); // the screen's copy gets it too
      setReceipt('idle');
      toast(t('seal.receiptOk'), 'success');
    } catch (e) {
      if (!(e instanceof LockedError)) setReceipt('failed'); // no usable answer: said on the page; the evidence is untouched
    }
  };

  const again = () => {
    setContext(EMPTY);
    setReceipt('idle');
    setStage({ name: 'pick' });
  };
  const leave = () => navigate('/app/home');

  const linkIsBad = context.url.trim() !== '' && !isLink(context.url);
  const filling = stage.name === 'ready' || stage.name === 'link'; // the two stages in which Seal is offered
  const canSeal = !busy && !linkIsBad && (stage.name === 'ready' || (stage.name === 'link' && isLink(context.url)));
  const choose = () => fileInput.current?.click();

  // Sanctuary Formation from real stages only: the check finished (read, fingerprint), stored encrypted, receipt.
  const formation =
    stage.name === 'checking' ? { formed: 0, working: true }
    : stage.name === 'ready' ? { formed: 2, working: false }
    : stage.name === 'sealed' && stage.item.sha256 ? { formed: stage.item.receipt ? 4 : 3, working: receipt === 'sending' }
    : null;

  let body;
  if (stage.name === 'pick') {
    body = (
      <div className="flex flex-col gap-3">
        <Button block onClick={choose}>{t('seal.pick')}</Button>
        <Button block variant="secondary" onClick={() => setStage({ name: 'link' })}>{t('seal.linkOnly')}</Button>
        <p className="font-ui text-sm text-muted">{t('seal.pickHint')}</p>
      </div>
    );
  } else if (stage.name === 'link') {
    body = (
      <Card className="flex flex-col gap-5">
        <h2 className="font-display text-xl text-ink">{t('seal.linkOnly')}</h2>
        <ContextFields value={context} onChange={setContext} linkRequired />
      </Card>
    );
  } else if (stage.name === 'checking') {
    body = (
      <div className="flex flex-col gap-3">
        <Loading label={t('seal.checking')} />
        <p className="font-ui text-sm text-muted">{t('seal.checkFirst')}</p>
      </div>
    );
  } else if (stage.name === 'ready') {
    body = (
      <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Picture src={stage.url} safe={stage.prepared.nsfw === 'safe'} />
        <Card className="self-start">
          <details>
            <summary className="min-h-11 cursor-pointer list-none font-ui text-base font-semibold text-primary [&::-webkit-details-marker]:hidden">
              {t('seal.contextTitle')}
            </summary>
            <div className="mt-4">
              <ContextFields value={context} onChange={setContext} linkRequired={false} />
            </div>
          </details>
        </Card>
      </div>
    );
  } else if (stage.name === 'unreadable' || stage.name === 'failed') {
    body = (
      <Card role="alert" className="flex flex-col gap-3">
        <p className="font-ui text-base font-medium text-ink">{stage.name === 'unreadable' ? t('seal.couldNotRead') : t('seal.failed')}</p>
        <Button variant="secondary" className="self-start" onClick={choose}>{t('seal.pick')}</Button>
        <Button variant="ghost" className="self-start" onClick={() => setStage({ name: 'link' })}>{t('seal.linkOnly')}</Button>
      </Card>
    );
  } else {
    const { item } = stage;
    const receivedLine = `${t('seal.receiptOk')} ${item.receipt ? when(item.receipt.serverTime, lang) : ''}`;
    body = (
      <>
        <Card className="flex flex-col items-center gap-4 p-6">
          <SealMoment at={item.sealedAt} fingerprint={(item.sha256 ?? item.phash ?? '').slice(0, 8)} />
          <p className="text-center font-display text-xl text-ink">{t('seal.reassure')}</p>
          <p className="text-center font-ui text-base text-muted">{t('seal.sealedBody')}</p>
        </Card>
        {item.sha256 && ( // a receipt exists for a fingerprint; a link-only item has none
          <Card className="flex flex-col gap-3">
            <h2 className="font-display text-xl text-ink">{t('seal.receiptTitle')}</h2>
            {item.receipt ? (
              <p role="status" className="flex items-center gap-2 font-ui text-base font-semibold text-primary">
                <Check aria-hidden size={20} />
                {receivedLine}
              </p>
            ) : (
              <>
                <p className="font-ui text-base text-muted">{t('seal.receiptBody')}</p>
                {receipt === 'failed' && <p role="alert" className="font-ui text-base text-danger">{t('seal.receiptFailed')}</p>}
                <Button variant="secondary" className="self-start" onClick={getReceipt} disabled={receipt === 'sending'}>
                  {receipt === 'sending' ? t('seal.receiptSending') : t('seal.receiptGet')}
                </Button>
              </>
            )}
          </Card>
        )}
      </>
    );
  }

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader
        title={source === 'threat' ? t('seal.titleThreat') : t('seal.title')}
        subtitle={t('seal.privacy')}
        onBack={leave}
      />
      {/* Hidden: the visible button opens it, so it needs no name and no tab stop of its own. */}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // the same file can be picked again after a failure
          if (file) void pick(file);
        }}
      />
      {body}
      {formation && <SealFormation formed={formation.formed} working={formation.working} />}
      {/* The keys keep each action its own button when the stage changes. Without them React would turn the
          "Not now" button into the "Seal" button in place, and a finger or a focus resting on "Not now" would
          suddenly be on "Seal". */}
      <BottomActionBar>
        {stage.name === 'sealed' ? (
          <>
            <Button key="view" block onClick={() => navigate(`/app/evidence/${stage.item.id}`)}>{t('seal.viewEvidence')}</Button>
            <Button key="again" block variant="ghost" onClick={again}>{t('seal.sealAnother')}</Button>
          </>
        ) : filling ? (
          <>
            <Button key="seal" block onClick={seal} disabled={!canSeal}>{t('seal.seal')}</Button>
            <Button key="not-now" block variant="ghost" onClick={leave}>{t('core:notNow')}</Button>
          </>
        ) : (
          <Button key="not-now" block variant="ghost" onClick={leave}>{t('core:notNow')}</Button>
        )}
      </BottomActionBar>
    </main>
  );
}
