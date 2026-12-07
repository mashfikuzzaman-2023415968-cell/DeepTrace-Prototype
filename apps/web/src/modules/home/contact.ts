// Where "Request a pilot" writes to (spec 7 row 11: a mailto link, no form, no backend).
// TODO(salwa): replace with the team address before the PR. `.invalid` is a reserved domain that can never
// deliver, so the placeholder cannot reach a stranger by mistake.
/** The team address for pilot requests (placeholder until the team confirms it). */
export const PILOT_EMAIL = 'pilot-address-pending@example.invalid';
