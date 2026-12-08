import { useUi } from '@/core/state/ui';

/** The language the person reads in now (the YAML data carries both). */
export const useLang = () => useUi((s) => s.lang);
