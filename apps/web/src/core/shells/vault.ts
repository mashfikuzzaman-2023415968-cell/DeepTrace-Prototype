// The shells' only door to Sara's session (core/store/session.ts, spec 4.2).
// Found by glob so the spine builds before the vault is merged.
// shortcut: with no vault the session is always locked (fail closed); the import becomes direct once p0-sara is merged.
type Session = { hasPin(): Promise<boolean>; lock(): void; isUnlocked(): boolean };
const mod = Object.values(import.meta.glob<{ session: Session }>('../store/session.ts', { eager: true }))[0];

/** Session functions the shells need; a locked stand-in until the vault exists. */
export const session: Session = mod?.session ?? { hasPin: async () => false, lock: () => {}, isUnlocked: () => false };
