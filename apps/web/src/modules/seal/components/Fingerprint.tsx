// Fingerprint: one hash value in monospace, with a Copy button (FR-3.1 on screen). Copying is announced by a toast.
import { Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUi } from '@/core/state/ui';

interface FingerprintProps {
  /** The name shown above the value, for example "SHA-256". */
  label: string;
  /** The hash, in lowercase hex. */
  value: string;
  /** The accessible name of the Copy button. */
  copyLabel: string;
}

/** A label, the value, and a Copy button beside it. */
export function Fingerprint({ label, value, copyLabel }: FingerprintProps) {
  const { t } = useTranslation('seal');
  const toast = useUi((s) => s.toast);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value); // needs a secure context (localhost or https); absent otherwise
      toast(t('detail.copied'), 'success');
    } catch {
      toast(t('detail.copyFailed'), 'error');
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="font-ui text-sm font-medium text-muted">{label}</span>
      <div className="flex items-stretch gap-2">
        <code className="min-w-0 flex-1 break-all rounded-input border border-porcelain bg-surface px-3 py-3 font-mono text-sm leading-relaxed text-ink">
          {value}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={copyLabel}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-input border border-edge bg-surface px-3 font-ui text-sm font-semibold text-primary hover:bg-primary-soft"
        >
          <Copy aria-hidden size={18} />
          <span aria-hidden="true">{t('detail.copy')}</span>
        </button>
      </div>
    </div>
  );
}
