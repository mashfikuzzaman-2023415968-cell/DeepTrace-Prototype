// Lists whose items arrive one after another as they scroll into view (fade up 12 px, 0.08 s apart). Content is always
// in the DOM; with reduced motion the items only fade.
import { motion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';
import { EASE_DAWN, useMotion } from '@/core/theme/motion';

const item: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_DAWN } } };

/** The list: starts its items when 15 percent of it is in view, once. */
export function Stagger({ as = 'ul', className, children, ...rest }: { as?: 'ul' | 'ol' | 'div'; className?: string; children: ReactNode } & Record<`data-${string}`, string>) {
  const m = useMotion();
  const Tag = motion[as];
  return (
    <Tag className={className} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }} variants={m.reduced ? m.stagger : { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }} {...rest}>
      {children}
    </Tag>
  );
}

/** One item of a Stagger. `lift`: the desktop hover lift, for cards (off for timeline steps and figures). */
export function Item({ as = 'li', className, children, lift = true, ...rest }: { as?: 'li' | 'div'; className?: string; children: ReactNode; lift?: boolean } & Record<`data-${string}`, string>) {
  const m = useMotion();
  const Tag = motion[as];
  return <Tag className={className} variants={m.reduced ? undefined : item} {...(lift ? m.lift : {})} {...rest}>{children}</Tag>;
}
