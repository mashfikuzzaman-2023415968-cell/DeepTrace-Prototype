// Builds the router from ROUTES and the module manifests (spec 4.3, 4.4).
import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { manifests } from './module';
import { ROUTES, type Shell } from './routes';
import { AppShell, PartnerShell, PrintShell, PublicShell } from './shells/Shells';

type Load = () => Promise<{ default: ComponentType }>;

/** Every route of ROUTES must be claimed by exactly one manifest, with the same shell. Throws otherwise (T-ROUTES). */
export function claimRoutes(): Map<string, Load> {
  const claims = new Map<string, Load>();
  for (const m of manifests) {
    for (const r of m.routes) {
      const def = ROUTES.find((d) => d.path === r.path);
      if (!def) throw new Error(`${m.id} claims ${r.path}, which is not in core/routes.ts`);
      if (def.module !== m.id || def.shell !== r.shell) throw new Error(`${r.path} belongs to ${def.module} (${def.shell}), not ${m.id} (${r.shell})`);
      if (claims.has(r.path)) throw new Error(`${r.path} claimed twice`);
      claims.set(r.path, r.load);
    }
  }
  const missing = ROUTES.filter((d) => !claims.has(d.path)).map((d) => d.path);
  if (missing.length) throw new Error(`Routes without a module: ${missing.join(', ')}`);
  return claims;
}

const SHELLS: Record<Shell, ComponentType> = { public: PublicShell, app: AppShell, partner: PartnerShell, print: PrintShell };
const gallery = Object.values(import.meta.glob<{ default: ComponentType }>('./ui/Gallery.tsx'))[0];

/** The app's router: one layout route per shell, lazy pages, redirects for unknown paths, dev-only Gallery. */
export function buildRouter() {
  const claims = claimRoutes();
  const children = (shell: Shell): RouteObject[] =>
    ROUTES.filter((d) => d.shell === shell).map((d) => ({
      id: d.path, // Placeholder finds its route by this id
      path: d.path,
      lazy: async () => ({ Component: (await claims.get(d.path)!()).default }),
    }));
  const routes: RouteObject[] = (Object.keys(SHELLS) as Shell[]).map((s) => ({ Component: SHELLS[s], children: children(s) }));
  if (import.meta.env.DEV && gallery) routes.push({ path: '/__gallery', lazy: async () => ({ Component: (await gallery()).default }) });
  routes.push({ path: '/app/*', element: <Navigate to="/app/home" replace /> }, { path: '*', element: <Navigate to="/" replace /> });
  return createBrowserRouter(routes);
}
