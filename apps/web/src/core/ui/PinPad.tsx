// PinPad (spec 6.3): a big numeric keypad for the 4 to 8 digit PIN. It hands the PIN up and never keeps it:
// after a wrong PIN it clears, and the digits exist only in this component's state until then.
import { Delete } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUi } from '../state/ui';
import { cx } from './cx';
import { num } from './format';

/** Props: `onSubmit` returns whether the PIN was right (false shows "did not work" and clears). */
export interface PinPadProps {
  onSubmit: (pin: string) => boolean | Promise<boolean>;
  minLength?: number;
  maxLength?: number;
  /** Heading above the dots; defaults to "Enter your PIN". */
  label?: string;
  /** An outside message, for example the wait after too many tries. */
  error?: string;
  disabled?: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const BASE = 'flex min-h-14 items-center justify-center rounded-card border disabled:opacity-50';
const KEY = `${BASE} border-edge bg-surface font-display text-2xl text-ink`;
const OK = `${BASE} border-primary bg-primary font-ui text-lg font-semibold text-surface`; // separate: two bg classes would fight

/** Keypad with masked dots. Physical digits, Backspace and Enter work too (desktop). */
export function PinPad({ onSubmit, minLength = 4, maxLength = 8, label, error, disabled }: PinPadProps) {
  const { t } = useTranslation('core');
  const lang = useUi((s) => s.lang);
  const [pin, setPin] = useState('');
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const off = disabled || busy;

  const press = (d: string) => {
    setWrong(false);
    setPin((p) => (p.length < maxLength ? p + d : p));
  };
  const erase = () => setPin((p) => p.slice(0, -1));
  const submit = async () => {
    if (pin.length < minLength || off) return;
    setBusy(true);
    let ok = false;
    try {
      ok = await onSubmit(pin);
    } catch {
      ok = false; // fail closed: an error reads as a wrong PIN and reveals nothing
    } finally {
      setBusy(false);
      setPin(''); // never keep the PIN, right, wrong or failed
    }
    setWrong(!ok);
  };

  // Physical keyboard (desktop). Re-subscribes each render so the handler always sees the current PIN.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (off) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') erase();
      else if (e.key === 'Enter') void submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const slots = Math.max(minLength, pin.length);
  const message = error ?? (wrong ? t('pin.wrong') : undefined);
  return (
    <div className="mx-auto flex w-full max-w-[22rem] flex-col items-center gap-5">
      <p className="font-display text-2xl font-semibold text-ink">{label ?? t('pin.enter')}</p>
      <div data-testid="pin-dots" aria-label={`${num(pin.length, lang)} / ${num(maxLength, lang)}`} className="flex gap-3">
        {Array.from({ length: slots }, (_, i) => (
          <span
            key={i}
            data-filled={i < pin.length}
            className={cx('h-3.5 w-3.5 rounded-full border-2 border-primary', i < pin.length && 'bg-primary')}
          />
        ))}
      </div>
      <p role="alert" className="min-h-6 text-center font-ui text-base text-danger">
        {message}
      </p>
      <div className="grid w-full grid-cols-3 gap-3">
        {KEYS.map((d) => (
          <button key={d} type="button" disabled={off} onClick={() => press(d)} className={KEY} aria-label={t('pin.digit', { n: d })}>
            {num(Number(d), lang)}
          </button>
        ))}
        <button type="button" disabled={off || !pin} onClick={erase} className={KEY} aria-label={t('pin.erase')}>
          <Delete aria-hidden size={24} />
        </button>
        <button type="button" disabled={off} onClick={() => press('0')} className={KEY} aria-label={t('pin.digit', { n: '0' })}>
          {num(0, lang)}
        </button>
        <button
          type="button"
          disabled={off || pin.length < minLength}
          onClick={() => void submit()}
          className={OK}
        >
          {t('pin.ok')}
        </button>
      </div>
    </div>
  );
}
