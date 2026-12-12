/** The vault's public door (spec 4.2): modules import from here, never from `db.ts`. */
export { caseStore } from './caseStore';
export { LockedError, session } from './session';
export { buildPackSummary, sourceGraph } from './summary';
export { HIDDEN, type Redaction, redactionCounts, redactText, suggestRedactions } from './redact';
