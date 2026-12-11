import { createContext, type ReactNode } from 'react';

/** The shell's default eyebrow for the current screen (its stage), used when a page passes none. */
export const EyebrowContext = createContext<ReactNode>(null);
