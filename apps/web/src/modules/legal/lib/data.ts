// The legal module's three data files (FR-6.1, FR-8.1, FR-11.1). They are YAML so a lawyer can read and sign them in
// the repo; Vite bundles the text (`?raw`) and the `yaml` package parses it once, at import time, on the phone.
import { parse } from 'yaml';
import type { Lang, RuleId } from '@/core/contracts';
import cardsSrc from '../data/cards.yaml?raw';
import rulesSrc from '../data/rules.yaml?raw';
import servicesSrc from '../data/services.yaml?raw';

/** A text in both languages. */
export type Bi = Record<Lang, string>;

/** One routing rule as written in rules.yaml (the condition itself is coded in route.ts). */
export interface Rule { id: RuleId; if: string; then: Bi; why: Bi; ref: string; cards: string[] }
/** The rule table with its version and sign-off status. */
export interface RuleTable { version: string; last_verified: string; signed_off_by: string; rules: Rule[] }
/** One plain-language law card. */
export interface LawCard { id: string; citation: string; last_verified: string; title: Bi; means: Bi; todo: Bi }
/** One directory entry. `number` is absent for a service the proposal names without a number. */
export interface Service {
  id: string; number?: string; email?: string; url?: string; owner: string; last_verified: string;
  phone_verified: boolean; ref: string; name: Bi; what: Bi; hours: Bi; cost: Bi;
}

/** The rule table (R1 to R16). */
export const RULES: RuleTable = parse(rulesSrc);
/** The ten law cards, in reading order. */
export const CARDS: LawCard[] = (parse(cardsSrc) as { cards: LawCard[] }).cards;
/** The service directory, most urgent first. */
export const SERVICES: Service[] = (parse(servicesSrc) as { services: Service[] }).services;

/** NFR-9 and proposal 10.6: a fact not checked for more than this many days is flagged. */
export const STALE_DAYS = 90;
const DAY_MS = 86_400_000;

/** True when `lastVerified` (YYYY-MM-DD) is more than 90 days before `now`. */
export function isStale(lastVerified: string, now: Date = new Date()): boolean {
  return now.getTime() - new Date(lastVerified).getTime() > STALE_DAYS * DAY_MS;
}

/** A card by id, or undefined for an unknown id. */
export function cardById(id: string): LawCard | undefined {
  return CARDS.find((c) => c.id === id);
}

/** A law card's title in the given language (exported as `legal.api.legalCardTitle`); the id itself if unknown. */
export function legalCardTitle(id: string, lang: Lang): string {
  return cardById(id)?.title[lang] ?? id;
}
