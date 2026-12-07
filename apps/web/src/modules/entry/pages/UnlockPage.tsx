// `/app/unlock`: PIN entry. A wrong PIN shows nothing but "try again" (fail closed). Forgot PIN = delete everything.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { caseStore, session } from '@/core/store';
import { Button, PinPad, Sheet } from '@/core/ui';
import { Step } from '../components/Step';
import { afterUnlock } from '../lib/session';

/** Unlocks and goes to the hub. Without a PIN on this device it goes to the start instead. */
export default function UnlockPage() {
  const { t } = useTranslation(['entry', 'core']);
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    session.hasPin().then((has) => { if (!has) navigate('/app', { replace: true }); });
  }, [navigate]);

  const submit = async (pin: string) => {
    const ok = await session.unlock(pin);
    if (!ok) {
      setError(t('core:pin.wrong'));
      return false;
    }
    afterUnlock();
    navigate('/app/home', { replace: true });
    return true;
  };
  const wipe = async () => {
    await caseStore.wipeAll();
    navigate('/app', { replace: true });
  };

  return (
    <Step title={t('notes.title')} back={false}>
      <PinPad error={error} onSubmit={submit} />
      <Button variant="ghost" onClick={() => setForgot(true)} className="self-center">{t('unlock.forgot')}</Button>
      <Sheet
        open={forgot}
        onOpenChange={setForgot}
        title={t('unlock.forgotTitle')}
        description={t('unlock.forgotBody')}
        footer={
          <>
            <Button variant="danger" block onClick={wipe}>{t('unlock.deleteAll')}</Button>
            <Button variant="secondary" block onClick={() => setForgot(false)}>{t('core:cancel')}</Button>
          </>
        }
      />
    </Step>
  );
}
