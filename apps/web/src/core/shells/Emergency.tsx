// The emergency button (CP-14, proposal 8.7, FR-2.6): one tap from every `/app` screen to the emergency window.
// Outlined, never a red fill (spec 6); it opens `/app/danger`, which stores nothing.
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../ui';

/** "জরুরি / Emergency" in the sticky top bar, next to QuickExit. Hidden on the window itself. */
export function EmergencyButton() {
  const { t } = useTranslation('core');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (pathname.replace(/\/$/, '') === '/app/danger') return null;
  return (
    <Button variant="danger" className="shrink-0 px-2.5 min-[400px]:px-3" data-testid="emergency-button" onClick={() => navigate('/app/danger', { state: { back: true } })}>
      {/* below 400 px the word alone fits beside Exit and the language switch (no sideways scroll at 360 px) */}
      <Phone aria-hidden size={18} className="hidden min-[400px]:block" />
      {t('emergency')}
    </Button>
  );
}
