// "Trace it on the internet" (CP-15): links the person gives, the links already in the case, and (only after its own
// unticked consent) open-web search results are opened once by DeepTrace's server and compared with the picture's
// fingerprint. Live results, words never proof; nothing joins the case until "Add to my case".
import { ExternalLink, Globe, Radar } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { getModuleApi } from '@/core/module';
import { useUi } from '@/core/state/ui';
import { caseStore } from '@/core/store';
import { Button, Card, date, num, StatusBadge, TextArea, time, Toggle } from '@/core/ui';
import { isMatch, MAX_LINKS, parseLinks, searchWeb, trace, webOffered, type Fingerprint, type TraceResult } from '../lib/trace';

type SpreadApi = { addTraceResult: (h: TraceResult, evidenceId?: string) => Promise<unknown> };

const TONE = { likely_same: 'warn', possibly_edited: 'info', no_match: 'neutral', no_picture: 'neutral', login_required: 'neutral', gone: 'success', unreachable: 'neutral', refused: 'neutral' } as const;

/** The live tracing card. `fp` is the sealed picture's (or the looked-up post's) fingerprint. */
export function TraceSection({ fp, evidenceId, picture }: { fp: Fingerprint | null; evidenceId?: string; picture: () => Promise<Blob | null> }) {
  const { t } = useTranslation(['discover', 'registry']);
  const navigate = useNavigate();
  const lang = useUi((s) => s.lang);
  const [links, setLinks] = useState('');
  const [offerWeb, setOfferWeb] = useState(false);
  const [useWeb, setUseWeb] = useState(false); // sends the picture to the search provider: never pre-ticked
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [results, setResults] = useState<TraceResult[]>([]);
  const [added, setAdded] = useState<string[]>([]);

  useEffect(() => {
    if (window.location.hash === '#trace') document.getElementById('trace')?.scrollIntoView?.(); // the presenter's "Trace" step
    webOffered().then(setOfferWeb).catch(() => undefined);
    // The case's own real links (not the fictional collection's) are suggested; the person can edit the list.
    caseStore.getGraph().then((g) => {
      const own = g.nodes.filter((n) => !n.simulated && n.url).map((n) => n.url!);
      if (own.length) setLinks((cur) => cur || own.join('\n'));
    }).catch(() => undefined);
  }, []);

  const run = async () => {
    if (!fp) return;
    setBusy(true);
    setNote(null);
    setResults([]);
    try {
      let seeds = parseLinks(links);
      if (useWeb) {
        const blob = await picture();
        const hits = blob ? await searchWeb(blob) : null;
        setUseWeb(false);
        if (hits === null) setNote(t(blob ? 'trace.webFailed' : 'trace.needFile'));
        else seeds = [...new Set([...seeds, ...hits])].slice(0, MAX_LINKS);
      }
      if (!seeds.length) { setNote((n) => n ?? t('trace.noLinks')); return; }
      await trace(seeds, fp, (r) => setResults((all) => [...all, r]));
    } finally {
      setBusy(false);
    }
  };

  const add = async (r: TraceResult) => {
    await getModuleApi<SpreadApi>('spread')?.addTraceResult(r, evidenceId);
    setAdded((a) => [...a, r.url]);
  };

  const found = results.filter(isMatch);

  return (
    <Card id="trace" className="flex scroll-mt-28 flex-col gap-4 p-5" data-testid="trace-section">
      <h2 className="flex items-center gap-2 font-display text-lg text-ink"><Radar aria-hidden size={20} className="shrink-0 text-primary" />{t('trace.title')}</h2>
      <p className="text-ink">{t('trace.body')}</p>
      <p role="note" className="rounded-input bg-primary-soft p-3 text-sm text-ink" data-testid="trace-honesty">{t('trace.honesty')}</p>
      {!fp ? <p className="text-muted">{t('trace.needPicture')}</p> : (
        <>
          <label htmlFor="trace-links" className="font-ui text-base font-medium text-ink">{t('trace.label')}</label>
          <TextArea id="trace-links" rows={4} autoCapitalize="off" autoComplete="off" spellCheck={false} value={links}
            onChange={(e) => setLinks(e.target.value)} aria-describedby="trace-hint" data-testid="trace-links" />
          <p id="trace-hint" className="text-sm text-muted">{t('trace.hint', { n: num(MAX_LINKS, lang) })}</p>
          {offerWeb && <Toggle checked={useWeb} onCheckedChange={setUseWeb} label={t('trace.web')} description={t('trace.webHint')} />}
          <Button className="self-start" disabled={busy || (!parseLinks(links).length && !useWeb)} onClick={() => void run()} data-testid="trace-run">
            <Globe aria-hidden size={18} />{busy ? t('trace.running') : t('trace.run')}
          </Button>
        </>
      )}
      {note && <p role="alert" className="text-ink">{note}</p>}
      {results.length > 0 && (
        <section className="flex flex-col gap-3" aria-live="polite" data-testid="trace-results">
          <p className="font-semibold text-ink">{t('trace.summary', { found: num(found.length, lang), total: num(results.length, lang) })}</p>
          <ol className="flex flex-col gap-3">
            {results.map((r) => (
              <li key={r.url}>
                <div className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4" data-testid="trace-result" data-status={r.status}>
                  <StatusBadge tone={TONE[r.status]} className="self-start">{t(`trace.status.${r.status}`)}</StatusBadge>
                  {r.hop > 0 && <p className="text-sm text-muted">{t('trace.hop', { n: num(r.hop, lang) })}</p>}
                  {r.channel && <p className="text-sm text-muted">{t('trace.inChannel', { channel: r.channel })}</p>}
                  {r.title && <p className="font-semibold text-ink">{r.title}</p>}
                  {r.postedAt && <p className="text-sm text-muted">{t('posted', { date: date(r.postedAt, lang), time: time(r.postedAt, lang) })}</p>}
                  <p className="flex items-center gap-1 break-all text-sm text-muted"><ExternalLink aria-hidden size={14} className="shrink-0" />{r.url}</p>
                  {r.forwardedFrom && <p className="break-all text-sm text-ink">{t('trace.forwarded', { url: r.forwardedFrom })}</p>}
                  {isMatch(r) && (added.includes(r.url)
                    ? <StatusBadge tone="success" className="self-start">{t('added')}</StatusBadge>
                    : <Button variant="secondary" className="self-start" onClick={() => void add(r)} data-testid="trace-add">{t('add')}</Button>)}
                </div>
              </li>
            ))}
          </ol>
          {added.length > 0 && <Button className="self-start" onClick={() => navigate('/app/spread/map')}>{t('map')}</Button>}
        </section>
      )}
    </Card>
  );
}
