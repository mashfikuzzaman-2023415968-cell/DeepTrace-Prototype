// An accepted occurrence also joins the case's own map, registry and custody log through the spread module's api
// (getModuleApi), so the existing evidence pack and reporting guides include it with the same rules as Find copies.
import type { MatchType, Platform } from '@/core/contracts';
import { getModuleApi } from '@/core/module';
import type { Occurrence } from './api';

type SpreadApi = {
  addCollectionMatch: (m: { id: string; platform: Platform; url: string; handle: string; postedAt: string; matchType: MatchType; phashDistance: number }) => Promise<unknown>;
  addTraceResult: (h: { url: string; status: 'likely_same' | 'possibly_edited'; title?: string; postedAt?: string; forwardedFrom?: string; phashDistance?: number }) => Promise<unknown>;
};
const PLATFORMS: Platform[] = ['facebook', 'telegram', 'whatsapp', 'imo', 'instagram', 'tiktok', 'x', 'website', 'other'];

/** Adds an accepted occurrence to the local case (simulated ones as collection matches, live ones as trace results). */
export async function mirror(o: Occurrence): Promise<void> {
  const spread = getModuleApi<SpreadApi>('spread');
  if (!spread) return;
  const postedAt = o.source_reported_published_at ?? o.first_observed_at;
  const edited = o.match_method === 'embedding';
  if (o.simulated) {
    await spread.addCollectionMatch({
      id: o.id, platform: PLATFORMS.includes(o.platform as Platform) ? (o.platform as Platform) : 'other', url: o.canonical_url,
      handle: o.container_ref ?? o.source_name, postedAt, matchType: o.sha256_match ? 'exact' : edited ? 'edited' : 'near', phashDistance: o.phash_distance ?? 0,
    });
  } else {
    await spread.addTraceResult({
      url: o.canonical_url, status: edited ? 'possibly_edited' : 'likely_same', postedAt,
      ...(o.title ? { title: o.title } : {}), ...(o.forwarded_from_url ? { forwardedFrom: o.forwarded_from_url } : {}),
      ...(o.phash_distance !== null ? { phashDistance: o.phash_distance } : {}),
    });
  }
}
