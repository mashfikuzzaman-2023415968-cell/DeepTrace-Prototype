// The "AI check" layer of `/app/signals/:id` (CP-14, spec 8.6 step 2, FR-4.7, FR-4.8). Nothing is sent until the
// person ticks the consent box (never pre-ticked) and taps the button. The answer is shown as an indicator: a state,
// a band, reasons, the model and its licence, and the sentence about what it cannot tell. Never a number.
import { BrainCircuit, Info } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EvidenceItem, SignalResult } from '@/core/contracts';
import { sha256Hex } from '@/core/crypto';
import { Button, Card, Sheet, StatusBadge, Toggle } from '@/core/ui';
import { modelInfo, runAiCheck, type ModelInfo } from '../lib/ai';

export interface AiLayerProps {
  item: EvidenceItem;
  result: SignalResult;
  /** The picture's bytes if the phone still has them (the kept blob or a file picked a moment ago), else null. */
  file: () => Promise<Blob | null>;
  onDone: (r: SignalResult) => void;
}

/** The consent card before the check, the indicator after it. */
export function AiLayer({ item, result, file, onDone }: AiLayerProps) {
  const { t } = useTranslation(['signals', 'core']);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const [about, setAbout] = useState(false);
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const ai = result.ai;

  // Read the model card (and let the server start loading the model) while the person reads the consent card.
  useEffect(() => { let live = true; void modelInfo().then((m) => live && setInfo(m)); return () => { live = false; }; }, []);

  const run = async (blob: Blob) => {
    setBusy(true);
    try {
      onDone((await runAiCheck(item, blob)).signals);
      setConsent(false); // a new check needs a new tick
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    if (!consent) return;
    const blob = await file();
    if (blob) return run(blob);
    picker.current?.click(); // the picture is not kept on this phone: the person chooses the same file again
  };

  const picked = async (f: File | undefined) => {
    if (!f) return;
    const same = (await sha256Hex(new Uint8Array(await f.arrayBuffer()))) === item.sha256;
    setMismatch(!same);
    if (same) await run(f);
  };

  const consentCard = (
    <div className="flex flex-col gap-3">
      <Toggle checked={consent} onCheckedChange={setConsent} label={t('ai.consent')} description={t('ai.consentHint')} />
      <input ref={picker} type="file" accept="image/*" hidden data-testid="ai-file"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void picked(f); }} />
      <Button className="self-start" disabled={!consent || busy} onClick={() => void start()} data-testid="ai-run">
        {busy ? t('ai.running') : ai ? t('ai.again') : t('ai.run')}
      </Button>
      {mismatch && <p role="alert" className="text-danger">{t('pick.mismatch')}</p>}
    </div>
  );

  return (
    <Card className="flex flex-col gap-4 p-5" data-testid="ai-layer" data-state={ai?.state ?? 'not_run'}>
      <div className="flex items-start gap-3">
        <BrainCircuit aria-hidden size={24} className="mt-0.5 shrink-0 text-primary" />
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-lg text-ink">{t('ai.title')}</h2>
          <p className="text-sm text-muted">{t('ai.subtitle')}</p>
        </div>
      </div>

      {ai && (
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className="font-display text-lg leading-snug text-ink" data-testid="ai-state">{t(`ai.state.${ai.state}`)}</p>
          {ai.band && <StatusBadge tone="info" className="self-start">{t(`ai.band.${ai.band}`)}</StatusBadge>}
          <ul className="flex flex-col gap-2">
            {ai.reasons.map((r) => (
              <li key={r} className="flex gap-3 rounded-card border border-porcelain bg-clarity p-3 text-ink">
                <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-[3px] bg-iris" />
                <span>{t(`ai.reason.${r}`)}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-card bg-primary-soft p-3 font-semibold text-ink">{t('ai.verdict')}</p>
          <p className="text-sm text-muted">{t('ai.model', { licence: ai.model.licence })}</p>
        </div>
      )}
      {!ai && <p className="rounded-card bg-primary-soft p-3 text-ink">{t('ai.verdict')}</p>}

      {consentCard}

      <Button variant="ghost" className="self-start" onClick={() => setAbout(true)}>
        <Info aria-hidden size={18} />{t('ai.about')}
      </Button>
      <Sheet open={about} onOpenChange={setAbout} title={t('ai.aboutTitle')}
        footer={<Button variant="secondary" block onClick={() => setAbout(false)}>{t('core:close')}</Button>}>
        <div className="flex flex-col gap-3 text-ink">
          <p>{t('ai.aboutWhat')}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">{t('ai.aboutModel')}</dt><dd className="break-all font-mono">{info?.id ?? ai?.model.id ?? '—'}</dd>
            <dt className="text-muted">{t('ai.aboutLicence')}</dt><dd>{info?.licence ?? ai?.model.licence ?? '—'}</dd>
            <dt className="text-muted">{t('ai.aboutHere')}</dt><dd>{info ? t(info.available ? 'ai.yes' : 'ai.no') : t('ai.unknown')}</dd>
          </dl>
          <p>{t('ai.aboutPrivacy')}</p>
          <p>{t('ai.aboutLimits')}</p>
          <p className="text-sm text-muted">{t('ai.aboutRef')}</p>
        </div>
      </Sheet>
    </Card>
  );
}
