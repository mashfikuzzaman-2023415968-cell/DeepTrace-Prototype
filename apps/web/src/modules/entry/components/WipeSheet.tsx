// The "delete everything" confirmation, shared by Unlock (forgot PIN) and the hub's More menu.
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { caseStore } from '@/core/store';
import { Button, Sheet } from '@/core/ui';

/** Confirms, wipes the vault, then returns to the neutral `/app`. `onDone` runs after the wipe (for a toast). */
export function WipeSheet({ open, onOpenChange, description, onDone }: {
  open: boolean; onOpenChange: (open: boolean) => void; description: string; onDone?: () => void;
}) {
  const { t } = useTranslation(['entry', 'core']);
  const navigate = useNavigate();
  const wipe = async () => {
    await caseStore.wipeAll();
    onDone?.();
    navigate('/app', { replace: true });
  };
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('unlock.forgotTitle')}
      description={description}
      footer={
        <>
          <Button variant="danger" block onClick={wipe}>{t('unlock.deleteAll')}</Button>
          <Button variant="secondary" block onClick={() => onOpenChange(false)}>{t('core:cancel')}</Button>
        </>
      }
    />
  );
}
