// "Coming in phase N" page that every generated module page renders until its owner replaces it.
import { useMatches, useNavigate } from 'react-router-dom';
import { ROUTES } from '../routes';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** Finds its own route in ROUTES (route ids are the path templates) and says which phase builds it. */
export default function Placeholder() {
  const navigate = useNavigate();
  const matches = useMatches();
  const route = ROUTES.find((r) => r.path === matches[matches.length - 1]?.id);
  const bn = document.documentElement.lang === 'bn';
  const phase = route ? (bn ? BN_DIGITS[route.phase] : String(route.phase)) : '?';
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-6 font-ui text-ink">
      <h1 className="font-display text-2xl">{bn ? `পর্যায় ${phase}-এ আসছে` : `Coming in phase ${phase}`}</h1>
      <p className="text-sm text-muted">{route?.module} · {route?.path}</p>
      <button type="button" onClick={() => navigate(-1)} className="min-h-11 self-start rounded-input border border-edge px-4">
        {bn ? 'ফিরে যান' : 'Back'}
      </button>
    </main>
  );
}
