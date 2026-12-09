// What a spread screen shows when the case could not be read for a reason other than a locked vault (fail closed:
// never "nothing here yet" for data that may exist).
import { CircleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState } from '@/core/ui';

/** The case could not be read: say so, and that the sealed evidence is unchanged. */
export function LoadFailed() {
  const { t } = useTranslation('spread');
  return (
    <Card role="alert">
      <EmptyState icon={<CircleAlert size={26} />} title={t('spread.loadFailed')} body={t('spread.loadFailedBody')} />
    </Card>
  );
}
