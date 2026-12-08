// TextArea: the multi-line sister of TextInput (spec 6.3 rule 6). 16 px so iOS does not zoom; a visible `edge` border.
import type { TextareaHTMLAttributes } from 'react';
import { cx } from './cx';

/** A multi-line input. Use it inside `Field` so its label, hint and error are announced. */
export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(
        'min-h-24 w-full rounded-input border border-edge bg-surface px-3 py-2 font-ui text-base text-ink aria-[invalid=true]:border-danger',
        className,
      )}
      {...rest}
    />
  );
}
