// S0 `/app`: looks like a plain, empty notes page (FR-1.1). Nothing here hints at what the app is for.
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { session } from '@/core/store';
import { Button } from '@/core/ui';
import { clearExitMark } from '../lib/session';

/** Neutral landing. "Open" goes to unlock when a PIN exists, else to the start of intake. */
export default function IndexPage() {
  const { t } = useTranslation('entry');
  const navigate = useNavigate();
  const open = async () => {
    if (await session.hasPin()) return navigate('/app/unlock');
    clearExitMark();
    navigate('/app/start');
  };
  return (
    <main className="mx-auto flex max-w-app flex-col gap-3 px-4 pt-4">
      <h1 className="font-ui text-2xl font-semibold text-ink">{t('notes.title')}</h1>
      <p className="text-muted">{t('notes.empty')}</p>
      <Button variant="ghost" onClick={open} className="self-start px-0 text-sm">
        {t('notes.open')}
      </Button>
    </main>
  );
}
