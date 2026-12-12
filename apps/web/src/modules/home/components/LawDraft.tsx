// Complaint draft builder, in the "Get ready" tab: a few optional choices turn into a plain draft the person can copy
// and take to PCSW, a thana, a lawyer or a committee. It names the matching sections (proposal 9.1). Nothing is saved
// or sent: the draft lives in this component's state and disappears on Clear or when the page closes.
import { Check, Copy, FileText, Phone, RotateCcw } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx, date, Field, TextArea, TextInput } from '@/core/ui';
import { useUi } from '@/core/state/ui';
import { digits } from '../digits';
import { actOf, DRAFT_KEPT, DRAFT_KINDS, DRAFT_OFFICES, DRAFT_PLATFORMS } from '../law';
import { Pill } from './LawActs';

const EMERGENCY = '999';

/** A labelled row of pills. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Adds or removes one value of a set. */
const flip = (set: string[], v: string) => (set.includes(v) ? set.filter((x) => x !== v) : [...set, v]);

/** The form and the draft beside it. Every choice is optional; the draft fills gaps with a blank to write in by hand. */
export function LawDraft() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const [kind, setKind] = useState<string | null>(null);
  const [what, setWhat] = useState('');
  const [plats, setPlats] = useState<string[]>([]);
  const [since, setSince] = useState('');
  const [office, setOffice] = useState<string | null>(null);
  const [kept, setKept] = useState<string[]>([]);
  const [danger, setDanger] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);

  const blank = t('law.draft.blank');
  const sections = DRAFT_KINDS.find((k) => k.id === kind)?.sections ?? [];
  const lines = [
    `${t('law.draft.to')}: ${office ? t(`law.draft.office.${office}`) : blank}`,
    `${t('law.draft.subject')}: ${t(kind ? `law.draft.kind.${kind}` : 'law.draft.kindAny')}`,
    '',
    t('law.draft.open'),
    `${t('law.draft.what')}: ${what.trim() || blank}`,
    `${t('law.draft.where')}: ${plats.length ? plats.map((p) => t(`law.draft.plat.${p}`)).join(', ') : blank}`,
    `${t('law.draft.since')}: ${since ? date(new Date(since), lang) : blank}`,
    `${t('law.draft.laws')}: ${sections.length ? sections.map((s) => `${t(`law.acts.${actOf(s)?.id}.name`)}, ${t(`law.sec.${s}.name`)}`).join('; ') : blank}`,
    `${t('law.draft.kept')}: ${kept.length ? kept.map((k) => t(`law.draft.keep.${k}`)).join(', ') : blank}`,
    '',
    t('law.draft.ask'),
    '',
    `${t('law.draft.date')}: ${blank}    ${t('law.draft.sign')}: ${blank}`,
  ];
  const text = lines.join('\n');

  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* no clipboard: the text is on screen to copy by hand */ }
  };
  const clear = () => { setKind(null); setWhat(''); setPlats([]); setSince(''); setOffice(null); setKept([]); setDanger(null); };

  return (
    <div className="flex flex-col gap-4" data-testid="law-draft">
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink md:text-2xl"><FileText aria-hidden size={22} className="text-primary" />{t('law.draft.title')}</h3>
        <p className="text-base text-muted">{t('law.draft.intro')}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-4 shadow-soft">
          <Row label={t('law.draft.qDanger')}>
            <Pill group="draft-danger" on={danger === true} onClick={() => setDanger(true)}>{t('law.draft.yes')}</Pill>
            <Pill group="draft-danger" on={danger === false} onClick={() => setDanger(false)}>{t('law.draft.no')}</Pill>
          </Row>
          {danger && (
            <a href={`tel:${EMERGENCY}`} className="flex min-h-11 items-center gap-2 rounded-input bg-warning-bg p-3 font-semibold text-ink" data-testid="draft-danger">
              <Phone aria-hidden size={18} />
              {t('law.draft.call', { number: digits(EMERGENCY, lang) })}
            </a>
          )}
          <Row label={t('law.draft.qKind')}>
            {DRAFT_KINDS.map((k) => <Pill key={k.id} group="draft-kind" on={kind === k.id} onClick={() => setKind(kind === k.id ? null : k.id)}>{t(`law.draft.kind.${k.id}`)}</Pill>)}
          </Row>
          <Field label={t('law.draft.qWhat')} hint={t('law.draft.whatHint')}>
            {(c) => <TextArea {...c} value={what} maxLength={1000} autoComplete="off" onChange={(e) => setWhat(e.target.value)} data-testid="draft-what" />}
          </Field>
          <Row label={t('law.draft.qWhere')}>
            {DRAFT_PLATFORMS.map((p) => <Pill key={p} group={`draft-plat-${p}`} on={plats.includes(p)} onClick={() => setPlats((x) => flip(x, p))}>{t(`law.draft.plat.${p}`)}</Pill>)}
          </Row>
          <Field label={t('law.draft.qSince')}>
            {(c) => <TextInput {...c} type="date" value={since} onChange={(e) => setSince(e.target.value)} />}
          </Field>
          <Row label={t('law.draft.qOffice')}>
            {DRAFT_OFFICES.map((o) => <Pill key={o} group="draft-office" on={office === o} onClick={() => setOffice(office === o ? null : o)}>{t(`law.draft.office.${o}`)}</Pill>)}
          </Row>
          <Row label={t('law.draft.qKept')}>
            {DRAFT_KEPT.map((k) => <Pill key={k} group={`draft-kept-${k}`} on={kept.includes(k)} onClick={() => setKept((x) => flip(x, k))}>{t(`law.draft.keep.${k}`)}</Pill>)}
          </Row>
        </div>
        <div className="flex flex-col gap-3">
          <p className="self-start rounded-full bg-sun px-3 py-1 text-sm font-semibold text-ink">{t('law.draft.badge')}</p>
          <pre className="min-h-80 whitespace-pre-wrap break-words rounded-panel border border-line bg-paper p-4 font-ui text-base text-ink" data-testid="draft-text">{text}</pre>
          <p className="text-sm text-muted">{t('law.draft.private')}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={() => void copy()} className={cx('inline-flex min-h-11 items-center justify-center gap-2 rounded-input px-5 font-semibold text-surface', 'bg-primary hover:bg-primary-hover')}>
              {copied ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={18} />}
              {t(copied ? 'law.draft.copied' : 'law.draft.copy')}
            </button>
            <button type="button" onClick={clear} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-input border border-edge bg-surface px-5 font-semibold text-primary hover:bg-primary-soft">
              <RotateCcw aria-hidden size={16} />
              {t('law.draft.clear')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
