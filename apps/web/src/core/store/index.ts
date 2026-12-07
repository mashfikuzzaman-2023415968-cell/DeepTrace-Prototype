/** The vault's public door (spec 4.2): modules import from here, never from `db.ts`. */
export { caseStore } from './caseStore';
export { LockedError, session } from './session';
export { buildPackSummary } from './summary';
