// Reveal: content fades up once when it scrolls into view (the `reveal` motion, spec 6.4). Content is never left hidden:
// where the browser cannot observe scrolling it simply shows, and reduced motion turns the move into a short fade.
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useMotion } from '../theme/motion';

/** Props: the content and a class name. */
export function Reveal({ children, className }: { children?: ReactNode; className?: string }) {
  const m = useMotion();
  if (typeof IntersectionObserver === 'undefined') return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }} variants={m.reveal}>
      {children}
    </motion.div>
  );
}
