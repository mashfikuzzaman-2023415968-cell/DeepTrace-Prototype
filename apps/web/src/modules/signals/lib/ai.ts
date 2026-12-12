// The AI check (CP-14, spec 8.6 step 2, proposal 6.0 step 2): the second layer of a signals result.
// Runs only after the person ticks the consent box and taps; the picture goes to `POST /api/analysis/image` once,
// is analysed in memory and kept nowhere. What comes back is an indicator in our words (three states, a band, reasons)
// and a 768-number embedding that Find copies can use. Never a percentage, never "fake" or "real".
import { analyseImage, api } from '@/core/api';
import type { AiAssessment, EvidenceItem, SignalResult } from '@/core/contracts';
import { caseStore } from '@/core/store';
import { analyse, sniff } from './analyse';

/** What the server answers. */
export interface AiResponse { assessment: AiAssessment; embedding: number[] | null }
/** `GET /api/analysis/model`, shown in "About this check". */
export interface ModelInfo { available: boolean; id: string; licence: string; card: string }

/** Used when the check cannot run here (offline, too big, wrong type): fail closed to "cannot assess". */
export const MODEL_FALLBACK = { id: 'prithivMLmods/Deep-Fake-Detector-v2-Model', licence: 'Apache-2.0' };

const MIME: Record<string, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** The model card, or null when the server cannot be reached. Asking also warms the model up on the server. */
export async function modelInfo(): Promise<ModelInfo | null> {
  const r = await api.get<ModelInfo>('/analysis/model');
  return r.ok ? r.data : null;
}

/** Can the browser draw these bytes? */
async function decodes(file: Blob): Promise<boolean> {
  try {
    (await createImageBitmap(file)).close();
    return true;
  } catch {
    return false;
  }
}

/**
 * Runs the AI check on one sealed picture and saves the answer: `signals.ai` on the item (the file layer is computed
 * first if it is missing), the embedding on the item, and a custody `ai_run` entry. Returns the saved result.
 * The caller must already hold the person's consent for this picture.
 */
export async function runAiCheck(item: EvidenceItem, file: Blob): Promise<{ signals: SignalResult; embedding?: number[] }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  const typed = new Blob([bytes], { type: (kind && MIME[kind]) || file.type || item.mime || '' });
  const r = await analyseImage<AiResponse>(typed);
  const ranAt = new Date().toISOString();
  const assessment: AiAssessment = r.ok
    ? r.data.assessment
    : { state: 'cannot_assess', band: null, reasons: [r.status === 415 ? 'unsupported_format' : 'model_unavailable'], model: MODEL_FALLBACK, ranAt };
  const embedding = r.ok && r.data.embedding?.length === 768 ? r.data.embedding : undefined;

  const fresh = (await caseStore.listEvidence()).find((e) => e.id === item.id) ?? item;
  const base: SignalResult = fresh.signals
    ?? { ...analyse(bytes, await decodes(typed)), ranAt, includeInPack: false };
  const signals: SignalResult = { ...base, ai: assessment };
  await caseStore.updateEvidence(item.id, { signals, ...(embedding ? { embedding } : {}) });
  await caseStore.appendCustody({ evidenceId: item.id, action: 'ai_run', detail: assessment.state });
  return { signals, ...(embedding ? { embedding } : {}) };
}
