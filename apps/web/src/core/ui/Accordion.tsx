// Accordion (Radix): long content in folded sections. One section open at a time unless `multiple`; the header is a
// 44 px button, the chevron turns, and Radix supplies the aria wiring and the focus behaviour.
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './cx';

/** One section: a stable value, its title and its folded-away content. */
export interface AccordionItem {
  value: string;
  title: ReactNode;
  body: ReactNode;
}

/** Props: the sections and `multiple` to allow more than one open at a time. */
export interface AccordionProps {
  items: AccordionItem[];
  multiple?: boolean;
  className?: string;
}

/** Folded sections. The open and close animations are the `dt-accordion-*` keyframes in tokens.css. */
export function Accordion({ items, multiple = false, className }: AccordionProps) {
  return (
    <AccordionPrimitive.Root type={multiple ? 'multiple' : 'single'} collapsible={!multiple} className={cx('flex flex-col gap-2', className)}>
      {items.map((item) => (
        <AccordionPrimitive.Item key={item.value} value={item.value} className="overflow-hidden rounded-card border border-edge bg-surface">
          <AccordionPrimitive.Header className="m-0">
            <AccordionPrimitive.Trigger className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left font-ui text-base font-semibold text-ink">
              {item.title}
              <ChevronDown
                aria-hidden
                size={20}
                className="shrink-0 text-primary transition-transform duration-200 motion-reduce:transition-none data-[state=open]:rotate-180"
              />
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content className="overflow-hidden data-[state=closed]:animate-[dt-accordion-up_0.2s_ease-in] data-[state=open]:animate-[dt-accordion-down_0.25s_ease-out]">
            <div className="border-t border-line px-4 pb-4 pt-3 font-ui text-base text-muted">{item.body}</div>
          </AccordionPrimitive.Content>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  );
}
