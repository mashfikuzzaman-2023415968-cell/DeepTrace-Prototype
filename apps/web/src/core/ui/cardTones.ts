// The Card surface tones as class lists, shared by Card and by tinted links (hub tiles).
/**
 * Surface tones: `surface` white (default); `clarity` porcelain blue for evidence and analysis; `embrace` peach for
 * support and consent; `sanctuary` lilac for gentle guidance; `observatory` deep navy for technical canvases.
 */
export type CardTone = 'surface' | 'clarity' | 'embrace' | 'sanctuary' | 'observatory';

/** The class list of each tone, for surfaces that are links or list items rather than a Card (hub tiles). */
export const CARD_TONES: Record<CardTone, string> = {
  surface: 'border-line bg-surface text-ink',
  clarity: 'border-porcelain bg-[color-mix(in_srgb,var(--porcelain)_55%,var(--surface))] text-ink',
  embrace: 'border-peach bg-[color-mix(in_srgb,var(--peach)_45%,var(--surface))] text-ink',
  sanctuary: 'border-lilac bg-[color-mix(in_srgb,var(--lilac)_50%,var(--surface))] text-ink',
  observatory: 'border-night bg-night text-paper',
};
