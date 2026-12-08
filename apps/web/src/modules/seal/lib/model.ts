/**
 * Where the on-device check's model comes from (spec 8.1: loaded lazily, from `public/models/nsfw/`, never from
 * the internet).
 *
 * The pinned packages cannot be bundled by Vite as the lockfile installs them (`@tensorflow/tfjs-core` is nested
 * where the hoisted backends cannot see it), so `docs/work/p1-sara/make_classifier_bundle.mjs` bundles them once
 * with esbuild into `public/models/nsfw/`. That file is part of our own app: served from the same origin, precached
 * by the service worker, and loaded only when a check runs.
 *
 * It is loaded with a module <script> tag, the one way Vite allows for a file in `public/`: a dynamic
 * `import(variable)` in source is rewritten by Vite with `?import`, and a public file may not be imported from
 * source. A module script cannot return anything, so the file registers itself under one namespaced global.
 */

/** One class probability, as the model answers. */
export interface Prediction {
  className: 'Drawing' | 'Hentai' | 'Neutral' | 'Porn' | 'Sexy';
  probability: number;
}

/** What the check needs from the model. The app uses the real one; tests pass a fake with the same shape. */
export interface NsfwModel {
  classify(img: HTMLCanvasElement): Promise<Prediction[]>;
}

/** Loads the model, or returns the load already in progress. */
export type ModelLoader = () => Promise<NsfwModel>;

/** What the bundle registers (see the `footer` in make_classifier_bundle.mjs). */
interface Classifier {
  load(name: string, options: { modelDefinitions: unknown[] }): Promise<NsfwModel>;
  MobileNetV2Model: unknown;
}
const GLOBAL = '__deeptraceClassifier';

/** The bundled classifier and model in our own `public/` folder (it follows the app's base path). */
const CLASSIFIER_URL = `${import.meta.env.BASE_URL}models/nsfw/classifier.js`;

/** Adds the module script once and resolves when it has run. */
function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = CLASSIFIER_URL;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove(); // a failed tag is taken away, so a later try adds a fresh one
      reject(new Error('the classifier could not load')); // fail closed: the caller answers `unsure`
    };
    document.head.appendChild(script);
  });
}

let script: Promise<void> | undefined; // the script tag is added once per page
let model: Promise<NsfwModel> | undefined;

/** The real loader: one load per page, however many pictures are checked. */
export const loadModel: ModelLoader = () => {
  script ??= loadScript();
  model ??= script
    .then(() => {
      const classifier = (globalThis as Record<string, unknown>)[GLOBAL] as Classifier | undefined;
      if (!classifier) throw new Error('the classifier did not register');
      return classifier.load('MobileNetV2', { modelDefinitions: [classifier.MobileNetV2Model] });
    })
    .catch((e: unknown) => {
      // A failure is not remembered: the next picture tries again. The script is fetched again only if it never
      // ran (offline on first use, for example); a module that did run cannot run twice, and is kept.
      model = undefined;
      if (!(GLOBAL in globalThis)) script = undefined;
      throw e;
    });
  return model;
};
