// Generates, for every module of core/routes.ts: module.ts, one placeholder page per route and stub i18n files.
// Never overwrites an existing file, so it is safe to re-run. Usage: node scripts/make_placeholders.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'apps/web/src/core/routes.ts'), 'utf8');
const routes = [...src.matchAll(/\{ path: '([^']+)', module: '(\w+)', shell: '(\w+)', phase: (\d) \}/g)]
  .map(([, path, module, shell, phase]) => ({ path, module, shell, phase }));
if (routes.length !== 43) throw new Error(`expected 43 routes in routes.ts, parsed ${routes.length}`);

/** '/app/registry/edit/:id?' -> 'RegistryEditIdPage'; '/app' and '/' -> 'IndexPage'. */
const pageName = (path) => {
  const words = path.split('/').filter((s) => s && s !== 'app').map((s) => s.replace(/[:?]/g, ''))
    .flatMap((s) => s.split('-')).map((s) => s[0].toUpperCase() + s.slice(1));
  return (words.join('') || 'Index') + 'Page';
};
const write = (file, text) => {
  if (existsSync(file)) return;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  console.log('created', file.slice(root.length + 1));
};

const byModule = new Map();
for (const r of routes) byModule.set(r.module, [...(byModule.get(r.module) ?? []), r]);
for (const [id, rs] of byModule) {
  const dir = join(root, 'apps/web/src/modules', id);
  const lines = rs.map((r) => `    { path: '${r.path}', shell: '${r.shell}', load: () => import('./pages/${pageName(r.path)}') },`);
  write(join(dir, 'module.ts'), `import type { ModuleManifest } from '@/core/module';

/** Manifest of the ${id} module (built in phase ${rs[0].phase}). Routes must match core/routes.ts exactly. */
const manifest: ModuleManifest = {
  id: '${id}',
  routes: [
${lines.join('\n')}
  ],
  i18n: { en: () => import('./i18n/en.json'), bn: () => import('./i18n/bn.json') },
};

export default manifest;
`);
  for (const r of rs) {
    write(join(dir, 'pages', `${pageName(r.path)}.tsx`), `import Placeholder from '@/core/shells/Placeholder';

/** ${r.path}: placeholder until phase ${r.phase}. Replace this file; keep the default export. */
export default function ${pageName(r.path)}() {
  return <Placeholder />;
}
`);
  }
  write(join(dir, 'i18n/en.json'), JSON.stringify({ placeholder: `Coming in phase ${rs[0].phase}` }, null, 2) + '\n');
  write(join(dir, 'i18n/bn.json'), JSON.stringify({ placeholder: `পর্যায় ${'০১২৩'[rs[0].phase]}-এ আসছে` }, null, 2) + '\n');
}
