// Dialog (spec 6.3 rule 3): a short question with two or three answers. A bottom sheet on phones (never a centred box
// there), a small centred box from tablet up. Radix gives the focus trap, Esc, the aria wiring and scroll lock.
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Props: controlled `open`, a title, optional description and footer. */
export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** For a decision that cannot be undone (role="alertdialog"), so screen readers announce it at once. */
  alert?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
}

/** A modal for one decision, such as "delete everything?". */
export function Dialog({ open, onOpenChange, title, description, alert = false, children, footer }: DialogProps) {
  const { t } = useTranslation('core');
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-ink opacity-40" />
        <RadixDialog.Content
          role={alert ? 'alertdialog' : 'dialog'}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className="pb-safe fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-hero bg-surface px-4 pt-4 shadow-soft md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:rounded-card md:border md:border-edge md:px-6"
        >
          <div className="flex items-start justify-between gap-4">
            <RadixDialog.Title className="pt-2 font-display text-2xl font-semibold text-ink">{title}</RadixDialog.Title>
            <RadixDialog.Close
              aria-label={t('close')}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-input text-ink"
            >
              <X aria-hidden size={22} />
            </RadixDialog.Close>
          </div>
          {description && <RadixDialog.Description className="font-ui text-base text-muted">{description}</RadixDialog.Description>}
          {children}
          {footer && <div className="flex flex-col gap-2 md:flex-row md:justify-end">{footer}</div>}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
