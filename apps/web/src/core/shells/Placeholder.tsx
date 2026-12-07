// "Coming in phase N" page that every generated module page renders until its owner replaces it.
import { useTranslation } from 'react-i18next';
import { useMatches, useNavigate } from 'react-router-dom';
import { ROUTES } from '../routes';
import { Button } from '../ui';

/** Finds its own route in ROUTES (route ids are the path templates) and shows the module's placeholder string. */
export default function Placeholder() {
  const navigate = useNavigate();
  const matches = useMatches();
  const route = ROUTES.find((r) => r.path === matches[matches.length - 1]?.id);
  const { t } = useTranslation([route?.module ?? 'core', 'core']);
  return (
    <main className="mx-auto flex max-w-app flex-col gap-4 p-6 font-ui text-ink">
      <h1 className="font-display text-2xl">{t('placeholder')}</h1>
      <p className="text-sm text-muted">{route?.module} · {route?.path}</p>
      <Button variant="secondary" onClick={() => navigate(-1)} className="self-start">
        {t('core:back')}
      </Button>
    </main>
  );
}
