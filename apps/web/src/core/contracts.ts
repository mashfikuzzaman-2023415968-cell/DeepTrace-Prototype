/**
 * Shared cross-module types (spec section 4.1). FROZEN after the scaffold: field names are final.
 * Change only by contract patch, and patches only add (spec 3.4).
 */
export type Lang = 'bn' | 'en';
export type ISODate = string;                 // new Date().toISOString()
export type Hex = string;                     // lowercase hex
export type ModuleId = 'entry'|'seal'|'signals'|'legal'|'home'|'pack'|'partner'|'ladder'|'spread'
  |'threat'|'registry'|'monitor'|'privacy'|'dashboard'|'demo'|'exposure'
  |'discover'|'assist'|'prevent';                                              // CP-14
export type ScenarioId = 's1-fake-page'|'s2-threat-shared-phone'|'s3-minor-sextortion'
  |'s4-male-sextortion'|'s5-police-refuse'|'s6-university';
export type Platform = 'facebook'|'telegram'|'whatsapp'|'imo'|'instagram'|'tiktok'|'x'|'website'|'other';

export type Situation = 'image_online'|'fake_image'|'threat_to_share'|'money_demand'|'helping_someone'
  |'identity_exposure';                                                       // CP-14: threat to reveal gender identity or sexuality (FR-2.7)
export type Wish = 'remove'|'keep_proof'|'talk'|'police'|'not_sure';
export interface TriageAnswers {
  situations: Situation[];
  wishes: Wish[];                              // order = priority (first tapped first)
  setting: 'none'|'university'|'factory';
  survivorGender: 'woman'|'man'|'other'|'prefer_not';   // CP-14 (D-13): never asked; always 'prefer_not'. Kept for the additive-only rule
  helper: boolean; notReady: boolean; wantsCounselling: boolean; policeRefused: boolean; sharedPhone: boolean;
  hasOriginal: 'yes'|'no'|'unknown';           // StopNCII needs the original
  freeText?: string;                           // optional, prompt says "no names or addresses"
}
/** Never persisted. `danger` and `under18` live in memory only (core/state); the age answer is never stored. */
export interface RouteExtras { danger?: boolean; under18?: 'yes'|'unsure'|'no'; pendingMatch?: boolean }

export interface Case {
  id: string; code: string;                    // code like "NT-7K4Q": "NT-" + 4 chars of ABCDEFGHJKMNPQRSTUVWXYZ23456789
  createdAt: ISODate; lang: Lang; triage: TriageAnswers | null;
  contact: { channel: 'none'|'sms'|'email'|'whatsapp'; value?: string };   // default none (FR-1.4)
  controlBefore?: 1|2|3|4|5; controlAfter?: 1|2|3|4|5;                     // FR-9.4
  demo?: ScenarioId;
  ext: Partial<Record<ModuleId, unknown>>;     // module-owned free-form data
}

export type CustodyAction = 'sealed'|'context_added'|'receipt_attached'|'signal_run'|'included_in_pack'
  |'excluded_from_pack'|'exported'|'match_approved'|'deleted'
  |'ai_run'|'redaction_applied';                                              // CP-14
/** Append-only. entryHash = sha256hex(prevHash + '|' + [id, caseId, evidenceId ?? '', at, action, detail].join('|')); first prevHash = 64 zeros (vector in Appendix E). */
export interface CustodyEntry { id: string; caseId: string; evidenceId?: string; at: ISODate;
  action: CustodyAction; detail: string; prevHash: Hex; entryHash: Hex }

export interface EvidenceContext { url?: string; platform?: Platform; account?: string;
  firstSeenAt?: ISODate; caption?: string; note?: string }
export type SignalState = 'indicators_found'|'no_indicators'|'cannot_assess';
export interface SignalResult { state: SignalState; band: 'low'|'medium'|'high'|null;   // never a percentage
  reasons: { key: 'exif_present'|'exif_stripped'|'recompressed'|'unsupported_format'|'provenance_marker_found'|'no_provenance_marker'; detail?: string }[];
  ranAt: ISODate; includeInPack: boolean;                                               // default false; covers both layers
  ai?: AiAssessment }                                                                   // CP-14: the AI check layer
/** CP-14: the pretrained classifier's answer, in our words. An indicator, never a verdict; never a percentage. */
export interface AiAssessment { state: SignalState; band: 'low'|'medium'|'high'|null;
  reasons: ('model_indicators'|'model_no_indicators'|'model_uncertain'|'too_small'|'unsupported_format'|'model_unavailable')[];
  model: { id: string; licence: string }; ranAt: ISODate }
export interface HashReceipt { sha256: Hex; serverTime: ISODate; sig: Hex }
export interface EvidenceItem { id: string; caseId: string;
  kind: 'image'|'screenshot'|'link'|'message'; sha256?: Hex; phash?: Hex;               // phash: 16 hex chars = 64 bits
  mime?: string; bytes?: number; width?: number; height?: number;
  blobId?: string;                                                                      // encrypted blob, never sent
  nsfw: 'explicit'|'unsure'|'safe'|'not_run';                                            // blurred unless 'safe'
  context: EvidenceContext; receipt?: HashReceipt; signals?: SignalResult; sealedAt: ISODate;
  source: 'survivor'|'threat'|'link_intake'|'monitoring';
  embedding?: number[] }                        // CP-14: 768 floats from the AI check; a vector, not an image; never in a pack

export type RegistryLabel = 'observed'|'survivor_reported'|'reported'|'officially_verified';
export type IncidentType = 'threat'|'manipulated_image'|'distribution'|'money_demand';
export type PackVariant = 'pcsw'|'lawyer';
export type ReportState = 'not_started'|'prepared'|'submitted'|'acknowledged'|'removed'|'refused'|'no_response';
export interface ReportStatus { platform: Platform|'pcsw'|'police'|'committee'; state: ReportState;
  reference?: string; updatedAt: ISODate; simulated: boolean }
export interface RegistryEntry { id: string; caseId: string; username?: string; profileUrl?: string; postUrl?: string;
  platform: Platform; observedAt: ISODate; incident: IncidentType;
  label: RegistryLabel;                         // exactly one (FR-14.2)
  labelEvidence?: string;                       // authority letter reference when officially_verified
  evidenceIds: string[]; reportStatus?: ReportStatus; includeIn: PackVariant[] }

export type RuleId = `R${1|2|3|4|5|6|7|8|9|10|11|12|13|14|15|16|17}`;   // R17: CP-14
export interface PlanStep { id: string; order: number; titleKey: string; who: string; when: string;   // i18n keys, namespace 'legal'
  action: { kind: 'route'; to: string } | { kind: 'tel'; number: string } | { kind: 'external'; url: string };
  mode: 'do_it_for_me'|'ill_do_it'; fromRules: RuleId[]; done: boolean }
export interface Plan { caseId: string; generatedAt: ISODate; rulesVersion: string; firedRules: RuleId[];
  steps: PlanStep[]; more: PlanStep[]; mediationAllowed: false; legalCardIds: string[] }   // R10: type-level guarantee

export type LadderStepId = 'platform_report'|'stopncii'|'pcsw_complaint'|'s40_tribunal';
export interface LadderStep { id: LadderStepId; status: 'not_started'|'in_progress'|'done'|'skipped'|'escalated';
  checkAt?: ISODate; note?: string; simulatedReply?: string }
export interface CheckIn { id: string; caseId: string; dueAt: ISODate; label: '24h'|'72h'|'7d'|'14d';
  channel: Case['contact']['channel']; state: 'scheduled'|'sent'|'answered'; simulated: true }
export interface Handover { id: string; caseId: string; recipient: 'pcsw'|'nlaso'|'university_committee'|'ngo';
  summary: PackSummary; token: string; createdAt: ISODate; expiresAt: ISODate;
  ack?: { at: ISODate; by: string; note: string; simulated: true } }
/** What a partner may ever receive. No pixels, no blobId, no PIN. Built by core/store/summary.ts. */
export interface PackSummary { caseCode: string; situations: Situation[]; firedRules: RuleId[];
  evidence: { sha256?: Hex; phash?: Hex; sealedAt: ISODate; context: EvidenceContext }[];
  registry: { label: RegistryLabel; platform: Platform; username?: string; postUrl?: string }[]; signalsIncluded: boolean;
  // CP-14: what the redaction review hid (counts only) and the source-graph summary. Values are redacted before building.
  redactions?: { kind: RedactionKind; count: number }[];
  graph?: PackGraph }
/** CP-14: the observed source graph in a pack or hand-over. Posts numbered by when they were observed (P1 first);
 *  `earliest` marks the earliest observed post, never the creator. URLs and labels are redacted before building. */
export interface PackGraph { nodes: number; edges: number; earliestObservedUrl?: string;
  posts: { n: number; kind: DistNode['kind']; platform: Platform; label: string; url?: string; at: ISODate; earliest: boolean }[];
  links: { source: number; target: number; label: EdgeLabel; hamming?: number }[] }
/** CP-14: what the redaction review can hide. */
export type RedactionKind = 'phone'|'email'|'address'|'own_profile'|'image_preview'|'other';

export interface MonitoringSettings { caseId: string; enabled: boolean;               // false by default (FR-15.1)
  sources: ('link_watch'|'simulated_public_feed')[]; until?: ISODate; paused: boolean;
  notifications: 'off'|'in_app'; watchId?: string }
export interface MonitoringAlert { id: string; caseId: string; foundAt: ISODate; url: string; channel?: string;
  similarity: 'likely_same'|'possibly_same'; phash: Hex; status: 'pending_review'|'approved'|'dismissed'; simulated: true }
export interface LinkWatchResult { url: string; status: 'live'|'removed'|'unknown'; checkedAt: ISODate; simulated: true }

export interface DistNode { id: string; caseId: string; kind: 'post'|'channel'|'page'; platform: Platform; label: string;
  url?: string; postedAt?: ISODate; firstSeenAt: ISODate; views?: number; evidenceId?: string; registryId?: string; simulated: boolean }
export type EdgeLabel = 'observed_forward'|'matching_copy'|'survivor_reported'|'edited_copy';   // edited_copy: CP-14
export interface DistEdge { id: string; caseId: string; from: string; to: string; label: EdgeLabel; hamming?: number }
export interface OutcomeRow { caseType: Situation; outcome: 'removed'|'complaint_registered'|'referred'
  |'closed_by_survivor'|'no_response'; institution: string; week: string }       // content-free (FR-10.2)

// ---- CP-14 (Phase 6): Find copies in the authorised collection ----
export type MatchType = 'exact'|'near'|'edited';
/** One fictional post of the authorised collection (spec 5.5). Always simulated. */
export interface CollectionPost { id: string; platform: Platform; url: string; handle: string; postedAt: ISODate; caption?: string; simulated: true }
/** A collection post that matches. Words only: "likely the same image" or "possibly an edited copy", never proof. */
export interface DiscoverMatch extends CollectionPost { matchType: MatchType; phashDistance: number;
  similarity: 'likely_same'|'possibly_edited'; earliestObserved: boolean }
