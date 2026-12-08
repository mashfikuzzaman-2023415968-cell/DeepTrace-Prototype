// Builds apps/web/public/models/nsfw/ once, from the packages pinned in the lockfile (nsfwjs and its peer
// @tensorflow/tfjs). Run from the repo root:  node docs/work/p1-sara/make_classifier_bundle.mjs
//
// Why a bundle of our own: as the lockfile installs them, Vite cannot bundle them. @tensorflow/tfjs-core is nested
// under apps/web/node_modules, where the hoisted tfjs-layers and backends cannot see it (472 "Could not resolve"
// errors), and this slice may not touch vite.config.ts. esbuild, which Vite itself uses, is given both roots.
// The result is part of our own app: served from the same origin, precached by the service worker, never fetched
// from the internet. It is loaded only when a picture is checked (modules/seal/lib/model.ts).
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../../..');
const web = join(root, 'apps/web');
const out = join(web, 'public/models/nsfw');
const require = createRequire(import.meta.url);
const { build } = require('esbuild');

/** The version a package is pinned to, read from where the lockfile installed it under apps/web. */
const versionOf = (name) => JSON.parse(readFileSync(join(web, 'node_modules', name, 'package.json'), 'utf8')).version;

rmSync(out, { recursive: true, force: true });
await build({
  stdin: {
    // The last line registers the two exports under one namespaced global: the app loads this file with a module
    // <script> tag (the one way Vite allows for a file in public/), and a module script cannot return anything.
    // It is written here, on the entry's own bindings, because minifying renames them.
    // (Real imports, not re-exports: only an import creates the local bindings the last line uses.)
    contents: [
      "import { load } from 'nsfwjs/core';",
      "import { MobileNetV2Model } from 'nsfwjs/models/mobilenet_v2';",
      'globalThis.__deeptraceClassifier = { load, MobileNetV2Model };',
      '',
    ].join('\n'),
    resolveDir: web, loader: 'js', sourcefile: 'classifier.js', // the output entry is named after it
  },
  bundle: true, splitting: true, format: 'esm', platform: 'browser', target: 'es2020', minify: true, legalComments: 'none',
  outdir: out, entryNames: 'classifier', chunkNames: 'chunks/[name]-[hash]',
  nodePaths: [join(web, 'node_modules'), join(root, 'node_modules')],
});

const files = readdirSync(out, { recursive: true }).filter((f) => statSync(join(out, f)).isFile());
for (const f of files) console.log(`${String(Math.round(statSync(join(out, f)).size / 1024)).padStart(6)} KB  public/models/nsfw/${f}`);
console.log(`built from nsfwjs ${versionOf('nsfwjs')} and @tensorflow/tfjs ${versionOf('@tensorflow/tfjs')} with esbuild ${require('esbuild').version}`);
