// Skeleton: a grey block that stands in for content still loading. Announced as "Loading", never read as content.
import { useTranslation } from 'react-i18next';
import { cx } from './cx';

/** A loading placeholder. Size it like what it stands in for (`className`, for example `h-4 w-40`). */
export function Skeleton({ className, label }: { className?: string; label?: string }) {
  const { t } = useTranslation('core');
  return (
    <span
      role="status"
      aria-label={label ?? t('loading')}
      className={cx('inline-block animate-pulse rounded-input bg-porcelain motion-reduce:animate-none', className)}
    />
  );
}
