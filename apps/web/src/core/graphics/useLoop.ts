// Whether a decorative loop may run (brief 18): never with reduced motion, never offscreen, never in a hidden tab.
// Contextual (one-shot) animations do not use this; they play once on a real state change.
import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState, type RefObject } from 'react';

/** Returns a ref for the looping element and whether its loop should run right now. */
export function useLoop<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const reduced = useReducedMotion() ?? false;
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  return [ref, !reduced && inView && visible];
}

/** A stable SVG id from React's useId (its colons would break `url(#…)`). */
export const svgId = (id: string) => `dt${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
