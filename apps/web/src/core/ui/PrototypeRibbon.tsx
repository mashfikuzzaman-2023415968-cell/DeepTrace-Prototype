// PrototypeRibbon: a thin, calm strip saying this is a prototype with fictional data. Not a warning, so not red.
import { useTranslation } from 'react-i18next';
import { cx } from './cx';

/** "Prototype · fictional data", for the top of a shell. */
export function PrototypeRibbon({ className }: { className?: string }) {
  const { t } = useTranslation('core');
  return (
    <div role="note" className={cx('bg-night px-4 py-1 text-center font-ui text-xs text-night-muted', className)}>
      {t('prototypeNote')}
    </div>
  );
}
