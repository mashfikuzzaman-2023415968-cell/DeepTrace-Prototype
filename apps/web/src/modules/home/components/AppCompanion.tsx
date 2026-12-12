// Law-Mate inside the app (Guided Clarity, on request): the same floating companion as on the public pages, mounted
// by the app shell only after the PIN. It never shows on the Notes disguise or the intake screens (the shell decides
// that), nor on /app/assist, which already is Law-Mate. Its chat lives in memory only: locking or leaving the app
// unmounts it and the chat is gone.
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { LawMateDock } from './LawMateDock';
import { LawMateProvider } from './LawMateContext';

/** The in-app companion: launcher and panel, logo-free, above the action bar. */
export default function AppCompanion() {
  // never suspend: the app screen must not wait for the home strings
  const { ready } = useTranslation('home', { useSuspense: false });
  const { pathname } = useLocation();
  if (!ready || pathname.replace(/\/$/, '') === '/app/assist') return null;
  return (
    <LawMateProvider inApp>
      <LawMateDock inApp />
    </LawMateProvider>
  );
}
