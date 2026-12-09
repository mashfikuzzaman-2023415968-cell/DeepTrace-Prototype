// /app/spread/link (FR-5.5, 5.9; demo beat 3): paste a public Telegram post link, see the post's public facts, seal it
// onto the map, find related posts **only in the channels this case already links**, add a link seen by hand.
// Everything Telegram here is fictional and badged Simulated. Only links, channel names and pHashes leave the phone.
import { Check } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { DistNode } from '@/core/contracts';
import { useUi } from '@/core/state/ui';
import { caseStore, LockedError } from '@/core/store';
import { BottomActionBar, Button, Card, ChoiceChips, Field, num, PageHeader, SimulatedBadge, StatusBadge, TextInput } from '@/core/ui';
import { ChildStopToggle } from '../components/ChildStop';
import { LoadFailed } from '../components/LoadFailed';
import { byObserved, earliest, postNodeId, type TgPost } from '../lib/graph';
import { addByHand, channelsOf, ChildStop, findRelated, isWebLink, lookUp, sealPost, type Lookup } from '../lib/spread';
import { useChildStop } from '../lib/useChildStop';
import { when } from '../lib/when';

type Notice = { tone: 'ok' | 'error'; text: string } | null;

/** What the page shows: the active case, its map and the channels it links (each table read once). */
async function load() {
  const [c, { nodes }, evidence] = await Promise.all([caseStore.getActiveCase(), caseStore.getGraph(), caseStore.listEvidence()]);
  return { caseId: c?.id ?? '', nodes: [...nodes].sort(byObserved), channels: channelsOf(nodes, evidence) };
}

/** The link fields: a URL keyboard, nothing corrected or remembered. */
const URL_INPUT = { type: 'url', inputMode: 'url', autoCapitalize: 'off', autoComplete: 'off', spellCheck: false } as const;

/** `/app/spread/link`. */
export default function SpreadLinkPage() {
  useChildStop();
  const { t } = useTranslation(['spread', 'core']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [caseId, setCaseId] = useState('');
  const [nodes, setNodes] = useState<DistNode[]>([]);
  const [channels, setChannels] = useState<string[]>([]);
  const [url, setUrl] = useState('');
  const [found, setFound] = useState<Lookup | null>(null);
  const [busy, setBusy] = useState<'lookup' | 'seal' | 'related' | 'manual' | null>(null);
  const [related, setRelated] = useState<Notice>(null);
  const [manual, setManual] = useState('');
  const [from, setFrom] = useState<string | null>(null);
  const [manualNote, setManualNote] = useState<Notice>(null);

  const [failed, setFailed] = useState(false);
  const toast = useUi((s) => s.toast);

  const show = useCallback((d: Awaited<ReturnType<typeof load>>) => {
    setCaseId(d.caseId);
    setNodes(d.nodes);
    setChannels(d.channels);
  }, []);
  const refresh = async () => show(await load());

  useEffect(() => {
    // Locked: the shell takes the person to the PIN screen. Anything else: say so (fail closed).
    load().then(show).catch((e: unknown) => { if (!(e instanceof LockedError)) setFailed(true); });
  }, [show]);

  /** Runs one step; the child stop leaves for the child path, a locked vault is left to the shell, else it says so. */
  const run = async (step: typeof busy, work: () => Promise<void>) => {
    setBusy(step);
    try {
      await work();
    } catch (e) {
      if (e instanceof ChildStop) navigate('/app/child', { replace: true });
      else if (!(e instanceof LockedError)) toast(t('spread.stepFailed'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const look = () => run('lookup', async () => {
    setFound(await lookUp(url));
  });
  const seal = (post: TgPost) => run('seal', async () => {
    await sealPost(post);
    await refresh();
  });
  const findMore = () => run('related', async () => {
    const r = await findRelated();
    if (r.ok) {
      setRelated({ tone: 'ok', text: r.added.length ? t('link.relatedAdded', { count: r.added.length, n: num(r.added.length, lang) }) : t('link.relatedNone') });
      await refresh();
    } else {
      setRelated({ tone: 'error', text: t(`link.${r.reason}`) });
    }
  });
  const addManual = () => run('manual', async () => {
    await addByHand(manual, from ?? undefined);
    setManual('');
    setManualNote({ tone: 'ok', text: t('link.manualAdded') });
    await refresh();
  });

  const post = found?.ok ? found.post : null;
  const onMap = post ? nodes.some((n) => n.id === postNodeId(caseId, post.channel, post.post)) : false;
  const first = earliest(nodes);
  const manualBad = manual.trim() !== '' && !isWebLink(manual);

  return (
    <main className="mx-auto flex max-w-app flex-col gap-6 px-4 pb-8 pt-2">
      <PageHeader title={t('link.title')} subtitle={t('link.intro')} onBack={() => navigate('/app/spread')} />
      {failed && <LoadFailed />}

      <Card className="flex flex-col gap-4">
        <Field
          label={t('link.field')}
          hint={t('link.hint')}
          error={found && !found.ok ? t(`link.${found.reason === 'shape' ? 'badShape' : found.reason}`) : undefined}
        >
          {(p) => (
            <TextInput
              {...p}
              {...URL_INPUT}
              placeholder="https://t.me/channel/123"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setFound(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && url.trim()) void look(); }}
            />
          )}
        </Field>
        <Button variant="secondary" className="self-start" onClick={look} disabled={!url.trim() || busy !== null}>
          {busy === 'lookup' ? t('link.looking') : t('link.lookup')}
        </Button>
      </Card>

      {post && (
        <Card className="flex flex-col gap-4" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <SimulatedBadge />
            <StatusBadge>{t('link.fictional')}</StatusBadge>
          </div>
          <div className="flex flex-col gap-1">
            <p className="break-all font-display text-xl text-ink">{post.channel}</p>
            <p className="font-ui text-base text-ink">{t('link.post', { n: num(post.post, lang, { useGrouping: false }) })}</p>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-0.5">
              <dt className="font-ui text-sm text-muted">{t('link.posted')}</dt>
              <dd className="font-ui text-base text-ink">{when(post.postedAt, lang)}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="font-ui text-sm text-muted">{t('sheet.views')}</dt>
              <dd className="font-ui text-base text-ink">{num(post.views, lang)}</dd>
            </div>
          </dl>
          {post.forwardedFrom && <p className="break-all font-ui text-base text-ink">{t('link.forwarded', { channel: post.forwardedFrom })}</p>}
          {onMap ? (
            <StatusBadge tone="success" icon={<Check aria-hidden size={14} />} className="self-start">{t('link.onMap')}</StatusBadge>
          ) : (
            <Button onClick={() => seal(post)} disabled={busy !== null}>{t('link.seal')}</Button>
          )}
        </Card>
      )}

      {channels.length > 0 && (
        <Card className="flex flex-col gap-3">
          <h2 className="font-display text-xl text-ink">{t('link.relatedTitle')}</h2>
          <p className="break-words font-ui text-sm text-muted">{t('link.relatedChannels', { list: channels.join(', ') })}</p>
          <Button variant="secondary" onClick={findMore} disabled={busy !== null}>{t('link.related')}</Button>
          {related && (
            <p role="status" className={related.tone === 'ok' ? 'font-ui text-base font-medium text-primary' : 'font-ui text-base text-danger'}>
              {related.text}
            </p>
          )}
        </Card>
      )}

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl text-ink">{t('link.manualTitle')}</h2>
        <Field label={t('link.manualField')} hint={t('link.manualHint')} error={manualBad ? t('link.manualBad') : undefined}>
          {(p) => (
            <TextInput
              {...p}
              {...URL_INPUT}
              value={manual}
              onChange={(e) => { setManual(e.target.value); setManualNote(null); }}
            />
          )}
        </Field>
        {nodes.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-ui text-base font-medium text-ink">{t('link.where')}</p>
            <ChoiceChips<string>
              label={t('link.where')}
              value={from ?? first?.id ?? null}
              onChange={setFrom}
              options={nodes.map((n) => ({ value: n.id, label: n.label }))}
            />
          </div>
        )}
        <Button variant="secondary" className="self-start" onClick={addManual} disabled={!isWebLink(manual) || busy !== null}>
          {t('link.manualAdd')}
        </Button>
        {manualNote && <p role="status" className="font-ui text-base font-medium text-primary">{manualNote.text}</p>}
      </Card>

      <ChildStopToggle />

      <BottomActionBar>
        <Button block onClick={() => navigate('/app/spread/map')}>{t('link.seeMap')}</Button>
        <Button block variant="ghost" onClick={() => navigate('/app/spread')}>{t('core:notNow')}</Button>
      </BottomActionBar>
    </main>
  );
}
