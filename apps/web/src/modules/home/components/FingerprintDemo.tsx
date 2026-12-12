// "Try the fingerprint" (proposal 6.2, step 2): pick a picture or type a line, and this page computes its SHA-256
// fingerprint with the browser's own crypto. The picture is never shown and never leaves the page. "Change one byte"
// fingerprints a copy with a single bit flipped, to show that any change gives a completely different fingerprint.
import { Fingerprint, ImageUp, Shuffle } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, num, TextInput } from '@/core/ui';
import { useUi } from '@/core/state/ui';

/** SHA-256 of some bytes as 64 lower-case hex characters. */
async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The same bytes with the lowest bit of the last byte flipped (one tiny change). */
function nudge(bytes: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  const c = bytes.slice();
  if (c.length) c[c.length - 1] ^= 1;
  return c;
}

/** A fingerprint in groups of 8, so it wraps on a phone instead of scrolling sideways. */
function Hex({ value, testid }: { value: string; testid: string }) {
  return <code className="block break-all rounded-input bg-paper p-3 font-mono text-sm text-ink" data-testid={testid}>{value.match(/.{1,8}/g)?.join(' ')}</code>;
}

/** The demo card. */
export function FingerprintDemo() {
  const { t } = useTranslation('home');
  const lang = useUi((s) => s.lang);
  const [bytes, setBytes] = useState<Uint8Array<ArrayBuffer> | null>(null);
  const [text, setText] = useState('');
  const [print, setPrint] = useState('');
  const [other, setOther] = useState('');

  const load = async (b: Uint8Array<ArrayBuffer>) => { setBytes(b); setOther(''); setPrint(await sha256(b)); };
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ''; // the same picture can be picked again
    if (f) { setText(''); await load(new Uint8Array(await f.arrayBuffer())); }
  };
  const onText = async (v: string) => { setText(v); if (v) await load(new TextEncoder().encode(v)); else { setBytes(null); setPrint(''); setOther(''); } };
  const differ = other ? [...other].filter((c, i) => c !== print[i]).length : 0;

  return (
    <div className="mt-10 flex flex-col gap-4 rounded-panel border border-line bg-surface p-5 shadow-soft md:p-6" data-testid="fp-demo">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-surface"><Fingerprint size={24} /></span>
        <span className="flex flex-col gap-1">
          <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{t('how.fp.title')}</h3>
          <span className="text-base text-muted">{t('how.fp.intro')}</span>
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-input border border-edge bg-paper px-4 py-3 font-semibold text-primary hover:bg-primary-soft focus-within:ring-2 focus-within:ring-primary">
          <ImageUp aria-hidden size={18} />
          {t('how.fp.pick')}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onFile(e)} data-testid="fp-file" />
        </label>
        <Field label={t('how.fp.or')}>
          {(c) => <TextInput {...c} value={text} autoComplete="off" onChange={(e) => void onText(e.target.value)} data-testid="fp-text" />}
        </Field>
      </div>
      {print && bytes && (
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className="text-sm font-semibold text-muted">{t('how.fp.yours', { n: num(bytes.length, lang) })}</p>
          <Hex value={print} testid="fp-hash" />
          <button type="button" onClick={async () => setOther(await sha256(nudge(bytes)))} className="inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-edge px-4 font-semibold text-primary hover:bg-primary-soft" data-testid="fp-nudge">
            <Shuffle aria-hidden size={16} />
            {t('how.fp.nudge')}
          </button>
          {other && (
            <>
              <Hex value={other} testid="fp-other" />
              <p className="text-base text-ink">{t('how.fp.differ', { n: num(differ, lang), total: num(64, lang) })}</p>
            </>
          )}
        </div>
      )}
      <p className="text-sm text-muted">{t('how.fp.private')}</p>
    </div>
  );
}
