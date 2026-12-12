// A tiny helper for open/closed sets of expandable cards (Guided Clarity disclosures).

/** A copy of `set` with `id` added if absent, removed if present. */
export function toggleIn(set: Set<string>, id: string): Set<string> {
  const n = new Set(set);
  if (n.has(id)) n.delete(id);
  else n.add(id);
  return n;
}
