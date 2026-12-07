// Toasts (spec 6.3 rule 8): announced politely by screen readers, shown above the BottomActionBar, dismissable.
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUi, type Toast } from '../state/ui';
import { cx } from './cx';

const TONE: Record<Toast['tone'], string> = {
  info: 'bg-ink text-paper',
  success: 'bg-primary text-surface',
  error: 'border border-danger bg-[var(--danger-bg)] text-danger',
};

/** Renders the toast queue from `useUi`. Mount once per shell. Push with `useUi.getState().toast(text)`. */
export function Toaster() {
  const { t } = useTranslation('core');
  const toasts = useUi((s) => s.toasts);
  const dismiss = useUi((s) => s.dismiss);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((x) => (
        <div key={x.id} className={cx('pointer-events-auto flex w-full max-w-app items-center gap-2 rounded-input py-1 pl-4 pr-1 shadow-soft', TONE[x.tone])}>
          <p className="flex-1 font-ui text-base">{x.text}</p>
          <button type="button" aria-label={t('close')} onClick={() => dismiss(x.id)} className="inline-flex min-h-11 min-w-11 items-center justify-center">
            <X aria-hidden size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
