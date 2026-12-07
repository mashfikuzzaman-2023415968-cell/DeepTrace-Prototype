// Sheet (spec 6.3 rule 3): slides up from the bottom instead of a centred dialog. Radix gives focus trap, Esc and aria.
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Props: controlled `open`, a title (required for screen readers), optional description and footer. */
export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}

/** A bottom sheet. On desktop it stays in the 720 px column. */
export function Sheet({ open, onOpenChange, title, description, children, footer }: SheetProps) {
  const { t } = useTranslation('core');
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink opacity-40" />
        <Dialog.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          className="pb-safe fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] max-w-app flex-col gap-4 overflow-y-auto rounded-t-hero bg-surface px-4 pt-4 shadow-soft md:px-6"
        >
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="pt-2 font-display text-2xl font-semibold text-ink">{title}</Dialog.Title>
            <Dialog.Close
              aria-label={t('close')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-input text-ink"
            >
              <X aria-hidden size={22} />
            </Dialog.Close>
          </div>
          {description && <Dialog.Description className="font-ui text-base text-muted">{description}</Dialog.Description>}
          {children}
          {footer && <div className="flex flex-col gap-2">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
