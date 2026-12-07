// UI state (spec 4.3, zustand). In memory only: `danger` and `under18` must die with the tab (the age answer is never stored).
import { create } from 'zustand';
import type { Lang } from '../contracts';
import { currentLang, i18n, setLang as applyLang } from '../i18n';

/** A short message shown at the bottom of the screen and read out by screen readers. */
export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}

/** The UI store's shape. */
export interface UiState {
  lang: Lang;
  toasts: Toast[];
  /** Triage said the person is in danger now: shells show help first. Never persisted. */
  danger: boolean;
  /** Triage said under 18: the child path writes nothing. Never persisted. */
  under18: boolean;
  setLang(lang: Lang): Promise<void>;
  toast(text: string, tone?: Toast['tone'], ms?: number): number;
  dismiss(id: number): void;
  setDanger(v: boolean): void;
  setUnder18(v: boolean): void;
}

let nextId = 1;

/** The app's UI store. Nothing here is written to storage except the language, which i18n saves. */
export const useUi = create<UiState>()((set, get) => ({
  lang: currentLang(),
  toasts: [],
  danger: false,
  under18: false,
  setLang: (lang) => applyLang(lang),
  toast: (text, tone = 'info', ms = 4000) => {
    const id = nextId++;
    set({ toasts: [...get().toasts, { id, text, tone }] });
    if (ms > 0) setTimeout(() => get().dismiss(id), ms);
    return id;
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setDanger: (danger) => set({ danger }),
  setUnder18: (under18) => set({ under18 }),
}));

// Keep `lang` in step with i18n, whoever changed it.
i18n.on('languageChanged', () => useUi.setState({ lang: currentLang() }));
