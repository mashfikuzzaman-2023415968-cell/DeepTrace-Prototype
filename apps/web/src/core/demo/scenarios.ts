/**
 * The six fictional demo scenarios (spec 5.1). Data only: `seed.ts` writes it through `caseStore`.
 * Every person, account and link here is invented and obviously fake; no picture shows a person.
 * `expectedRules` and `expectedSteps` are copied from the 5.1 table so P1's tests can assert them literally.
 */
import type {
  DistNode, EdgeLabel, EvidenceItem, LadderStep, ModuleId, RegistryEntry, RouteExtras, RuleId, ScenarioId, TriageAnswers,
} from '../contracts';
import type { DemoHashKey } from './hashes';
import s1Screenshot from './img/s1-screenshot.png';
import s2Threat1 from './img/s2-threat-1.png';
import s2Threat2 from './img/s2-threat-2.png';
import s4Threat from './img/s4-threat.png';
import s5Screenshot from './img/s5-screenshot.png';

/** An evidence item before it has a case: `picture` is a bundled PNG (its blob is sealed), `phashKey` names its demo hash. */
export interface SeedEvidence {
  key: string;
  kind: EvidenceItem['kind'];
  source: EvidenceItem['source'];
  nsfw: EvidenceItem['nsfw'];
  context: EvidenceItem['context'];
  picture?: string;
  phashKey?: DemoHashKey;
  receipt?: boolean; // attach a server-time receipt signed with the demo secret
}
/** A registry entry that points at seed evidence by key. */
export type SeedRegistry = Omit<RegistryEntry, 'id' | 'caseId' | 'evidenceIds'> & { evidenceKeys: string[] };
/** A map node keyed locally; `seed.ts` turns keys into case-scoped ids. */
export type SeedNode = Omit<DistNode, 'id' | 'caseId' | 'evidenceId'> & { key: string; evidenceKey?: string };
/** A map edge between two node keys. */
export interface SeedEdge { from: string; to: string; label: EdgeLabel; hamming?: number }

/** Everything preloaded for one scenario besides its triage. */
export interface ScenarioRecords {
  evidence: SeedEvidence[];
  registry: SeedRegistry[];
  nodes: SeedNode[];
  edges: SeedEdge[];
  ladder: LadderStep[];
  /** Module data written with `caseStore.setExt` (for example S4's `threat.paid`). */
  ext?: Partial<Record<ModuleId, unknown>>;
}

/** One scenario: who it is (fictional), what they answered, where the app opens, what the rules must give. */
export interface Scenario {
  id: ScenarioId;
  persona: { name: string; age: number };
  triage: TriageAnswers | null; // null: S3 stores nothing at all
  extras: RouteExtras;          // in memory only, never persisted
  opensAt: string;
  expectedRules: RuleId[];
  expectedSteps: string[];
  records: ScenarioRecords | null; // null only for S3, which stores nothing
}

/** Triage with the defaults of an intake where the question was skipped. */
function triage(t: Partial<TriageAnswers> & Pick<TriageAnswers, 'situations' | 'wishes'>): TriageAnswers {
  return {
    setting: 'none', survivorGender: 'prefer_not', helper: false, notReady: false, wantsCounselling: false,
    policeRefused: false, sharedPhone: false, hasOriginal: 'unknown', ...t,
  };
}

/** The ladder of 10.4 with every step untouched; scenarios override single steps. */
function ladder(over: Partial<Record<LadderStep['id'], Omit<LadderStep, 'id'>>> = {}): LadderStep[] {
  const ids: LadderStep['id'][] = ['platform_report', 'stopncii', 'pcsw_complaint', 's40_tribunal'];
  return ids.map((id) => ({ id, status: 'not_started', ...over[id] }));
}

const S1_PAGE_POST = 'https://facebook.com/fake.page.demo/posts/101';

/** S1, Mitu: a fake page and two group posts that copied it (Hamming 3 and 5 from the sealed screenshot). */
const s1Records: ScenarioRecords = {
  evidence: [
    { key: 'link', kind: 'link', source: 'survivor', nsfw: 'not_run',
      context: { url: S1_PAGE_POST, platform: 'facebook', account: '@fake_profile_21', firstSeenAt: '2026-12-05T19:40:00.000Z' } },
    { key: 'shot', kind: 'screenshot', source: 'survivor', nsfw: 'safe', picture: s1Screenshot, phashKey: 'A_origin', receipt: true,
      context: { url: S1_PAGE_POST, platform: 'facebook', account: '@fake_profile_21', firstSeenAt: '2026-12-05T19:40:00.000Z' } },
    // The two copies are sealed records of what was seen in the groups (hash and context, no picture), so a
    // live seal of the bundled S1 picture clusters with them (FR-5.1, spec 1.2 minute 5).
    { key: 'copy1', kind: 'screenshot', source: 'survivor', nsfw: 'not_run', phashKey: 'A_copy1',
      context: { url: 'https://facebook.com/groups/demo.classmates/posts/202', platform: 'facebook', firstSeenAt: '2026-12-06T08:15:00.000Z' } },
    { key: 'copy2', kind: 'screenshot', source: 'survivor', nsfw: 'not_run', phashKey: 'A_copy2',
      context: { url: 'https://facebook.com/groups/demo.campus.chat/posts/318', platform: 'facebook', firstSeenAt: '2026-12-06T13:50:00.000Z' } },
  ],
  registry: [
    { username: '@fake_profile_21', profileUrl: 'https://facebook.com/fake.page.demo', postUrl: S1_PAGE_POST, platform: 'facebook',
      observedAt: '2026-12-05T19:40:00.000Z', incident: 'manipulated_image', label: 'observed', evidenceKeys: ['link', 'shot'], includeIn: ['pcsw'] },
  ],
  nodes: [
    { key: 'page', kind: 'post', platform: 'facebook', label: 'fake.page.demo/posts/101', url: S1_PAGE_POST,
      firstSeenAt: '2026-12-05T19:40:00.000Z', evidenceKey: 'shot', simulated: false },
    { key: 'g1', kind: 'post', platform: 'facebook', label: 'groups/demo.classmates/posts/202', url: 'https://facebook.com/groups/demo.classmates/posts/202',
      firstSeenAt: '2026-12-06T08:15:00.000Z', evidenceKey: 'copy1', simulated: false },
    { key: 'g2', kind: 'post', platform: 'facebook', label: 'groups/demo.campus.chat/posts/318', url: 'https://facebook.com/groups/demo.campus.chat/posts/318',
      firstSeenAt: '2026-12-06T13:50:00.000Z', evidenceKey: 'copy2', simulated: false },
  ],
  edges: [
    { from: 'page', to: 'g1', label: 'matching_copy', hamming: 3 },
    { from: 'page', to: 'g2', label: 'matching_copy', hamming: 5 },
  ],
  ladder: ladder({ platform_report: { status: 'in_progress' } }),
};

/** S5, Joya: one sealed screenshot; the map is built live in beat 3 from the Telegram links below. */
const s5Records: ScenarioRecords = {
  evidence: [
    { key: 'shot', kind: 'screenshot', source: 'survivor', nsfw: 'safe', picture: s5Screenshot, phashKey: 'B_origin',
      context: { url: 'https://t.me/demo_dhaka_gossip/412', platform: 'telegram', firstSeenAt: '2026-11-02T20:10:00.000Z' } },
  ],
  registry: [],
  nodes: [],
  edges: [],
  // "Ladder step 3 refused": the thana refused, so the PCSW/police step is escalated to the s.40 route (R7).
  ladder: ladder({ pcsw_complaint: { status: 'escalated', note: 'police_refused' } }),
};

/** S2, Shathi: two screenshots of the threatening messages (pictures of text bubbles, no person); no registry yet. */
const s2Records: ScenarioRecords = {
  evidence: [
    { key: 'threat1', kind: 'screenshot', source: 'threat', nsfw: 'safe', picture: s2Threat1,
      context: { platform: 'whatsapp', account: '01XXXXXXXXX', firstSeenAt: '2026-12-03T21:15:00.000Z' } },
    { key: 'threat2', kind: 'screenshot', source: 'threat', nsfw: 'safe', picture: s2Threat2,
      context: { platform: 'whatsapp', account: '01XXXXXXXXX', firstSeenAt: '2026-12-04T07:30:00.000Z' } },
  ],
  registry: [],
  nodes: [],
  edges: [],
  ladder: ladder(),
};

/** S4, Tanvir: one threat screenshot; he says he already paid (`ext.threat.paid`, read by the threat module). */
const s4Records: ScenarioRecords = {
  evidence: [
    { key: 'threat', kind: 'screenshot', source: 'threat', nsfw: 'safe', picture: s4Threat,
      context: { platform: 'instagram', account: '@demo_stranger_404', firstSeenAt: '2026-12-06T22:05:00.000Z' } },
  ],
  registry: [],
  nodes: [],
  edges: [],
  ladder: ladder(),
  ext: { threat: { paid: true } },
};

/** S6, Nabila: a link to the campus group post; monitoring stays off (the default). */
const s6Records: ScenarioRecords = {
  evidence: [
    { key: 'link', kind: 'link', source: 'survivor', nsfw: 'not_run',
      context: { url: 'https://facebook.com/groups/demo.campus.notice/posts/44', platform: 'facebook', firstSeenAt: '2026-12-04T16:20:00.000Z' } },
  ],
  registry: [],
  nodes: [],
  edges: [],
  ladder: ladder(),
};

/** Beat 3 of the demo (spec 5.3): the caseworker pastes these three public links in this order. */
export const S5_TELEGRAM_LINKS = [
  'https://t.me/demo_dhaka_gossip/412',
  'https://t.me/demo_campus_talk/77',
  'https://t.me/demo_city_updates/1305',
] as const;
/** Beat 3: the link the caseworker adds by hand (Survivor-reported edge). */
export const S5_FACEBOOK_LINK = 'https://facebook.com/fake.page.demo';

/** All six scenarios, keyed by id. */
export const SCENARIOS: Record<ScenarioId, Scenario> = {
  's1-fake-page': {
    id: 's1-fake-page', persona: { name: 'Mitu', age: 21 },
    triage: triage({ situations: ['fake_image', 'image_online'], wishes: ['remove', 'keep_proof', 'police'], survivorGender: 'woman', hasOriginal: 'unknown' }),
    extras: {}, opensAt: '/app/home',
    expectedRules: ['R3', 'R4', 'R6', 'R10'],
    expectedSteps: ['platform_report', 'seal_evidence', 'pcsw_pack', 'family_card'],
    records: s1Records,
  },
  's2-threat-shared-phone': {
    id: 's2-threat-shared-phone', persona: { name: 'Shathi', age: 29 },
    triage: triage({ situations: ['threat_to_share'], wishes: ['keep_proof', 'police'], survivorGender: 'woman', hasOriginal: 'yes', sharedPhone: true }),
    extras: {}, opensAt: '/app',
    expectedRules: ['R6', 'R10', 'R15'],
    expectedSteps: ['threat_path', 'seal_evidence', 'pcsw_pack'],
    records: s2Records,
  },
  's3-minor-sextortion': {
    id: 's3-minor-sextortion', persona: { name: 'Rakib', age: 17 },
    triage: null, // the child path stores nothing (FR-2.2)
    extras: { under18: 'yes' }, opensAt: '/app/age',
    expectedRules: ['R2'],
    expectedSteps: ['child_path'],
    records: null, // and never will: S3 creates no case
  },
  's4-male-sextortion': {
    id: 's4-male-sextortion', persona: { name: 'Tanvir', age: 24 },
    triage: triage({ situations: ['threat_to_share', 'money_demand'], wishes: ['keep_proof', 'police'], survivorGender: 'man', hasOriginal: 'yes' }),
    extras: {}, opensAt: '/app/threat',
    expectedRules: ['R5', 'R6', 'R10', 'R13', 'R15'],
    expectedSteps: ['sextortion_mode', 'threat_path', 'seal_evidence', 'pcsw_pack'],
    records: s4Records,
  },
  's5-police-refuse': {
    id: 's5-police-refuse', persona: { name: 'Joya', age: 26 },
    triage: triage({ situations: ['image_online', 'fake_image'], wishes: ['remove', 'police'], survivorGender: 'other', helper: true, policeRefused: true, hasOriginal: 'no' }),
    extras: {}, opensAt: '/app/spread/link',
    expectedRules: ['R3', 'R4', 'R6', 'R7', 'R10', 'R12', 'R13'],
    expectedSteps: ['platform_report', 'pcsw_pack', 's40_route', 'family_card', 'authorisation'],
    records: s5Records,
  },
  's6-university': {
    id: 's6-university', persona: { name: 'Nabila', age: 20 },
    triage: triage({ situations: ['image_online'], wishes: ['remove', 'keep_proof', 'police'], survivorGender: 'woman', setting: 'university' }),
    extras: {}, opensAt: '/app/plan',
    expectedRules: ['R3', 'R6', 'R8', 'R10'],
    expectedSteps: ['platform_report', 'seal_evidence', 'pcsw_pack', 'committee'],
    records: s6Records,
  },
};
